/**
 * Integração dos repositórios de clientes e veículos: unicidade, inativação com OS ativa (índice
 * e estados de `ordens_servico`) e transferência de dono preservando o cliente das OS.
 *
 * Só roda com TEST_DATABASE_URL e TEST_DIRECT_URL definidas (regra R19) e nunca contra produção.
 * Cria os próprios dados fictícios (R28) e os remove no fim.
 */

import { PrismaPg } from '@prisma/adapter-pg';
import dotenv from 'dotenv';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { criarRepositorioPrisma as criarRepoClientes } from '../../src/modules/clientes/repository.js';
import { criarRepositorioPrisma as criarRepoFaturamento } from '../../src/modules/faturamento/repository.js';
import { criarRepositorioPrisma as criarRepoOs } from '../../src/modules/os/repository.js';
import { criarServicoOs } from '../../src/modules/os/service.js';
import { criarRepositorioPrisma as criarRepoVeiculos } from '../../src/modules/veiculos/repository.js';

dotenv.config({ quiet: true });

const urlApi = process.env['TEST_DATABASE_URL'];
const urlDireta = process.env['TEST_DIRECT_URL'];

// O banco fica em outra região: cada caso faz dezenas de idas e vindas.
vi.setConfig({ testTimeout: 90_000 });

describe.skipIf(!urlApi || !urlDireta)(
  'repositórios de clientes e veículos (projeto de teste)',
  () => {
    const direto = new pg.Client({ connectionString: urlDireta });
    const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: urlApi ?? '' }) });
    const clientes = criarRepoClientes(() => prisma);
    const veiculos = criarRepoVeiculos(() => prisma);
    const ordens = criarRepoOs(() => prisma);

    const sufixo = randomUUID().replace(/\D/g, '').slice(0, 8).padEnd(8, '0');
    const usuarioId = randomUUID();
    const clientesCriados: string[] = [];
    const veiculosCriados: string[] = [];
    const osCriadas: string[] = [];
    const pecasCriadas: string[] = [];

    // Documentos fictícios distintos por execução (o banco não valida o dígito verificador).
    const doc = (n: number) => `0${sufixo}${String(n).padStart(2, '0')}`;

    async function novoCliente(n: number) {
      const c = await clientes.criar({
        nome: `Cliente de teste ${n}`,
        documento: doc(n),
        telefone: '1100000000',
        email: null,
        endereco: null,
      });
      clientesCriados.push(c.id);
      return c;
    }

    async function novoVeiculo(clienteId: string, placa: string) {
      const v = await veiculos.criar(
        {
          clienteId,
          placa,
          marca: 'Marca',
          modelo: 'Modelo',
          ano: 2015,
          cor: null,
          quilometragem: 1000,
        },
        () => {},
      );
      veiculosCriados.push(v.id);
      return v;
    }

    async function novaOs(clienteId: string, veiculoId: string, status: string) {
      const r = await direto.query<{ id: string }>(
        `INSERT INTO ordens_servico (cliente_id, veiculo_id, queixa, quilometragem_entrada, status, aberta_por)
       VALUES ($1, $2, 'Teste', 1000, $3::status_enum, $4) RETURNING id`,
        [clienteId, veiculoId, status, usuarioId],
      );
      const id = r.rows[0]!.id;
      osCriadas.push(id);
      return id;
    }

    beforeAll(async () => {
      await direto.connect();
      await direto.query(
        "INSERT INTO auth.users (id, aud, role, email) VALUES ($1, 'authenticated', 'authenticated', $2)",
        [usuarioId, `${usuarioId}@teste.local`],
      );
      await direto.query(
        "INSERT INTO perfis (usuario_id, nome, email, perfil) VALUES ($1, 'Atendente de teste', $2, 'ATENDENTE')",
        [usuarioId, `${usuarioId}@teste.local`],
      );
    });

    afterAll(async () => {
      if (osCriadas.length > 0) {
        await direto.query('DELETE FROM avisos WHERE os_id = ANY($1)', [osCriadas]);
        await direto.query('DELETE FROM aprovacoes WHERE os_id = ANY($1)', [osCriadas]);
        await direto.query('DELETE FROM observacoes WHERE os_id = ANY($1)', [osCriadas]);
        await direto.query(
          'DELETE FROM autorizacoes_desconto WHERE orcamento_id IN (SELECT id FROM orcamentos WHERE os_id = ANY($1))',
          [osCriadas],
        );
        await direto.query(
          'DELETE FROM itens_orcamento WHERE orcamento_id IN (SELECT id FROM orcamentos WHERE os_id = ANY($1))',
          [osCriadas],
        );
        await direto.query('DELETE FROM orcamentos WHERE os_id = ANY($1)', [osCriadas]);
        await direto.query('DELETE FROM diagnosticos WHERE os_id = ANY($1)', [osCriadas]);
        await direto.query('DELETE FROM pecas_usadas WHERE os_id = ANY($1)', [osCriadas]);
        await direto.query('SET session_replication_role = replica');
        await direto.query('DELETE FROM pagamentos WHERE os_id = ANY($1)', [osCriadas]);
        await direto.query('RESET session_replication_role');
        await direto.query('SET session_replication_role = replica');
        await direto.query('DELETE FROM movimentacoes_estoque WHERE os_id = ANY($1)', [osCriadas]);
        await direto.query('RESET session_replication_role');
        // O histórico é só de inserção (gatilho); só esta sessão de limpeza o ignora.
        await direto.query('SET session_replication_role = replica');
        await direto.query('DELETE FROM historico_transicoes WHERE os_id = ANY($1)', [osCriadas]);
        await direto.query('RESET session_replication_role');
        await direto.query('DELETE FROM ordens_servico WHERE id = ANY($1)', [osCriadas]);
      }
      if (pecasCriadas.length > 0) {
        await direto.query('DELETE FROM pecas WHERE id = ANY($1)', [pecasCriadas]);
      }
      if (veiculosCriados.length > 0) {
        await direto.query('DELETE FROM veiculos WHERE id = ANY($1)', [veiculosCriados]);
      }
      if (clientesCriados.length > 0) {
        await direto.query('DELETE FROM clientes WHERE id = ANY($1)', [clientesCriados]);
      }
      await direto.query('DELETE FROM perfis WHERE usuario_id = $1', [usuarioId]);
      await direto.query('DELETE FROM auth.users WHERE id = $1', [usuarioId]);
      await direto.end();
      await prisma.$disconnect();
    });

    const abrirOs = async (clienteId: string, veiculoId: string, km: number) => {
      const aberta = await criarServicoOs({ repo: ordens, agora: () => new Date() }).abrir(
        { clienteId, veiculoId, queixa: 'Teste', quilometragemEntrada: km },
        { id: usuarioId, perfil: 'ATENDENTE' },
      );
      osCriadas.push(aberta.id);
      return aberta;
    };

    it('abrir OS grava o histórico e só aumenta a quilometragem do veículo', async () => {
      const c = await novoCliente(7);
      const v = await novoVeiculo(c.id, `WWW${sufixo.slice(0, 4)}`);
      const os = await abrirOs(c.id, v.id, 1500);
      expect(os.status).toBe('ABERTA');
      expect((await veiculos.buscarPorId(v.id))?.quilometragem).toBe(1500);
      const historico = await direto.query<{ para: string }>(
        'SELECT para FROM historico_transicoes WHERE os_id = $1',
        [os.id],
      );
      expect(historico.rows).toEqual([{ para: 'ABERTA' }]);

      await direto.query("UPDATE ordens_servico SET status = 'CANCELADA' WHERE id = $1", [os.id]);
      await abrirOs(c.id, v.id, 10);
      expect((await veiculos.buscarPorId(v.id))?.quilometragem).toBe(1500);
    });

    it('duas aberturas simultâneas no mesmo veículo criam uma só OS', async () => {
      const c = await novoCliente(8);
      const v = await novoVeiculo(c.id, `VVV${sufixo.slice(0, 4)}`);
      const r = await Promise.allSettled([abrirOs(c.id, v.id, 2000), abrirOs(c.id, v.id, 2000)]);
      expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
      expect(r.find((x) => x.status === 'rejected')).toMatchObject({
        reason: { codigo: 'veiculo_com_os_ativa' },
      });
    });

    it('abrir OS e inativar o cliente ao mesmo tempo não deixa cliente inativo com OS', async () => {
      const c = await novoCliente(9);
      const v = await novoVeiculo(c.id, `UUU${sufixo.slice(0, 4)}`);
      const [abertura] = await Promise.allSettled([
        abrirOs(c.id, v.id, 2000),
        clientes.inativarSemOsAtiva(c.id),
      ]);
      const ativo = (await clientes.buscarPorId(c.id))?.ativo;
      expect(ativo).toBe(abertura.status === 'fulfilled');
    });

    it('dois diagnósticos simultâneos: só um leva a OS a DIAGNOSTICADA', async () => {
      const c = await novoCliente(0);
      const v = await novoVeiculo(c.id, `TTT${sufixo.slice(0, 4)}`);
      const os = await abrirOs(c.id, v.id, 2000);
      const servico = criarServicoOs({ repo: ordens, agora: () => new Date() });
      const r = await Promise.allSettled([
        servico.diagnosticar(os.id, { texto: 'Um' }, usuarioId, true),
        servico.diagnosticar(os.id, { texto: 'Dois' }, usuarioId, true),
      ]);
      expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
      const historico = await direto.query(
        "SELECT 1 FROM historico_transicoes WHERE os_id = $1 AND para = 'DIAGNOSTICADA'",
        [os.id],
      );
      expect(historico.rowCount).toBe(1);
    });

    it('grava o orçamento, mantém um só conjunto de itens e confirma', async () => {
      const c = await clientes.criar({
        nome: 'Cliente do orçamento',
        documento: `11${sufixo}0`,
        telefone: '1100000000',
        email: null,
        endereco: null,
      });
      clientesCriados.push(c.id);
      const v = await novoVeiculo(c.id, `SSS${sufixo.slice(0, 4)}`);
      const os = await abrirOs(c.id, v.id, 2000);
      const servico = criarServicoOs({ repo: ordens, agora: () => new Date() });

      const catalogo = await direto.query<{ id: string }>(
        'SELECT id FROM servicos WHERE ativo LIMIT 1',
      );
      const dados = {
        itens: [{ tipo: 'SERVICO' as const, id: catalogo.rows[0]!.id, quantidade: 2 }],
        descontoCentavos: 0,
      };
      const diagnosticada = await servico.diagnosticar(
        os.id,
        { texto: 'Revisar', itens: dados.itens },
        usuarioId,
        true,
      );
      expect(diagnosticada.diagnostico?.itens).toHaveLength(1);
      await expect(
        veiculos.inativar(v.id, (comOsAtiva) => {
          if (comOsAtiva) throw new Error('com OS ativa');
        }),
      ).rejects.toThrow('com OS ativa');
      await servico.orcar(os.id, dados, 'ATENDENTE');
      const salvo = await servico.orcar(os.id, dados, 'ATENDENTE');
      expect(salvo.orcamento?.itens).toHaveLength(1);

      const subtotal = salvo.orcamento!.subtotalCentavos;
      await servico.orcar(
        os.id,
        { ...dados, descontoCentavos: Math.floor(subtotal / 2) },
        'ATENDENTE',
      );
      await servico.solicitarDesconto(os.id, { id: usuarioId, perfil: 'ATENDENTE' });
      const { itens } = await servico.listarSolicitacoes({ pagina: 1, limite: 100 });
      const pedido = itens.find((s) => s.osId === os.id)!;
      expect(pedido.decidivel).toBe(true);
      const decidido = await servico.decidirDesconto(pedido.id, usuarioId, { aprovar: true });
      expect(decidido.status).toBe('APROVADA');
      const avisos = await direto.query<{ tipo: string }>(
        'SELECT tipo FROM avisos WHERE os_id = $1',
        [os.id],
      );
      expect(avisos.rows.map((r) => r.tipo)).toContain('DESCONTO_DECIDIDO');

      const confirmado = await servico.confirmarOrcamento(os.id, {
        id: usuarioId,
        perfil: 'ATENDENTE',
      });
      expect(confirmado.status).toBe('AGUARDANDO_APROVACAO');

      const atendente = { id: usuarioId, perfil: 'ATENDENTE' as const };
      await servico.revisarOrcamento(os.id, atendente);
      const respondivel = await servico.confirmarOrcamento(os.id, atendente);
      await servico.responderOrcamento(
        os.id,
        {
          resultado: 'APROVADA',
          canal: 'BALCAO',
          totalCentavos: respondivel.orcamento!.totalCentavos,
        },
        atendente,
      );
      await servico.iniciarExecucao(os.id, usuarioId);
      await servico.anotar(os.id, 'Desmontado', usuarioId);
      const pedido2 = await servico.pedirComplemento(os.id, { texto: 'Extra', itens: dados.itens });
      const complemento = pedido2.complementos[0]!;
      const revisado = await servico.revisarComplemento(os.id, complemento.id, dados, 'ATENDENTE');
      const respondida = await servico.responderComplemento(
        os.id,
        complemento.id,
        {
          resultado: 'APROVADA',
          canal: 'TELEFONE',
          totalCentavos: revisado.complementos[0]!.totalCentavos,
        },
        atendente,
      );
      expect(respondida.status).toBe('EM_EXECUCAO');
      expect(respondida.complementos[0]?.situacao).toBe('APROVADO');
      expect(respondida.orcamento?.itens).toHaveLength(1);
    });

    it('013 CA05: duas OS disputam a mesma peça sem deixar o saldo negativo', async () => {
      const r = await direto.query<{ id: string }>(
        "INSERT INTO pecas (codigo, descricao, preco_centavos, saldo) VALUES ($1, 'Peça de teste', 1000, 2) RETURNING id",
        [`T${sufixo}`],
      );
      const pecaId = r.rows[0]!.id;
      pecasCriadas.push(pecaId);
      const servico = criarServicoOs({ repo: ordens, agora: () => new Date() });
      const atendente = { id: usuarioId, perfil: 'ATENDENTE' as const };
      const itens = [{ tipo: 'PECA' as const, id: pecaId, quantidade: 2 }];

      async function emExecucao(n: number) {
        const c = await novoCliente(n);
        const v = await novoVeiculo(c.id, `T${n}${sufixo.slice(0, 4)}`);
        const os = await abrirOs(c.id, v.id, 2000);
        await servico.diagnosticar(os.id, { texto: 'Trocar', itens }, usuarioId, true);
        await servico.orcar(os.id, { itens, descontoCentavos: 0 }, 'ATENDENTE');
        await servico.confirmarOrcamento(os.id, atendente);
        await servico.responderOrcamento(
          os.id,
          { resultado: 'APROVADA', canal: 'BALCAO', totalCentavos: 2000 },
          atendente,
        );
        await servico.iniciarExecucao(os.id, usuarioId);
        return os.id;
      }
      const ids = [await emExecucao(20), await emExecucao(21)];

      const resultados = await Promise.allSettled(
        ids.map((id) => servico.lancarPeca(id, { pecaId, quantidade: 2 }, usuarioId)),
      );

      expect(resultados.map((x) => x.status).sort()).toEqual(['fulfilled', 'rejected']);
      const saldo = await direto.query<{ saldo: number }>('SELECT saldo FROM pecas WHERE id = $1', [
        pecaId,
      ]);
      expect(saldo.rows[0]!.saldo).toBe(0);

      // 014, 015 e 017 no banco: a que levou a peça é entregue, a outra é cancelada.
      const vencedora = ids[resultados.findIndex((x) => x.status === 'fulfilled')]!;
      const outra = ids.find((id) => id !== vencedora)!;
      await servico.concluir(vencedora, usuarioId);
      const entregue = await servico.entregar(
        vencedora,
        [{ forma: 'PIX', valorCentavos: 2000 }],
        usuarioId,
      );
      expect(entregue.status).toBe('ENTREGUE');
      const cancelada = await servico.cancelar(
        outra,
        { motivo: 'Teste', naoDevolver: [] },
        atendente,
      );
      expect(cancelada.status).toBe('CANCELADA');
      const datas = await direto.query<{ ok: boolean }>(
        'SELECT iniciada_em IS NOT NULL AND concluida_em IS NOT NULL AND entregue_em IS NOT NULL AS ok FROM ordens_servico WHERE id = $1',
        [vencedora],
      );
      expect(datas.rows[0]!.ok).toBe(true);

      // 016 e 019 no banco: filtros, histórico e faturamento do dia.
      const achada = await servico.listar(
        { pagina: 1, limite: 10, numero: entregue.numero, cliente: 'cliente de teste' },
        'ATENDENTE',
      );
      expect(achada.itens.map((o) => o.id)).toEqual([vencedora]);
      const { itens: passos } = await servico.historico(vencedora, 'GERENTE');
      expect(passos.at(-1)?.para).toBe('ENTREGUE');
      const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format();
      const entregues = await criarRepoFaturamento(() => prisma).entregues(hoje, hoje);
      expect(entregues.find((o) => o.id === vencedora)?.pagamentos).toEqual([
        { forma: 'PIX', valorCentavos: 2000 },
      ]);
    });

    it('documento e placa são únicos no banco', async () => {
      const c = await novoCliente(1);
      await expect(
        clientes.criar({
          nome: 'Outro',
          documento: c.documento,
          telefone: '1100000000',
          email: null,
          endereco: null,
        }),
      ).rejects.toMatchObject({ code: 'P2002' });
      await novoVeiculo(c.id, `ZZZ${sufixo.slice(0, 4)}`);
      await expect(novoVeiculo(c.id, `ZZZ${sufixo.slice(0, 4)}`)).rejects.toMatchObject({
        code: 'P2002',
      });
    });

    it('busca por nome e por parte do documento', async () => {
      const c = await novoCliente(2);
      const porNome = await clientes.listar({ pagina: 1, limite: 20, q: 'cliente de teste 2' });
      expect(porNome.itens.some((i) => i.id === c.id)).toBe(true);
      const porDoc = await clientes.listar({ pagina: 1, limite: 20, q: c.documento.slice(0, 8) });
      expect(porDoc.itens.some((i) => i.id === c.id)).toBe(true);
    });

    it('inativa cliente sem OS ativa', async () => {
      const c = await novoCliente(3);
      const inativo = await clientes.inativarSemOsAtiva(c.id);
      expect(inativo?.ativo).toBe(false);
    });

    it('cliente com OS ativa não é inativado; com OS entregue ou cancelada, é', async () => {
      const c = await novoCliente(4);
      const v = await novoVeiculo(c.id, `YYY${sufixo.slice(0, 4)}`);
      const os = await novaOs(c.id, v.id, 'EM_EXECUCAO');
      expect(await clientes.inativarSemOsAtiva(c.id)).toBeNull();
      expect((await clientes.buscarPorId(c.id))?.ativo).toBe(true);

      await direto.query("UPDATE ordens_servico SET status = 'ENTREGUE' WHERE id = $1", [os]);
      expect((await clientes.inativarSemOsAtiva(c.id))?.ativo).toBe(false);
    });

    it('transferir o veículo mantém o cliente das OS já abertas', async () => {
      const antigo = await novoCliente(5);
      const novo = await novoCliente(6);
      const v = await novoVeiculo(antigo.id, `XXX${sufixo.slice(0, 4)}`);
      const os = await novaOs(antigo.id, v.id, 'CANCELADA');

      const transferido = await veiculos.transferir(v.id, novo.id, () => {});
      expect(transferido.clienteId).toBe(novo.id);
      const linha = await direto.query<{ cliente_id: string }>(
        'SELECT cliente_id FROM ordens_servico WHERE id = $1',
        [os],
      );
      expect(linha.rows[0]?.cliente_id).toBe(antigo.id);
    });
  },
);
