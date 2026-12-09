import { totalAPagar, type NaoDevolvida, type Pagamento } from '../../src/modules/os/fechamento.js';
import {
  pecasAprovadas,
  type PecaAprovada,
  type PecaUsada,
} from '../../src/modules/os/pecas-usadas.js';
/**
 * Dublês dos testes de clientes e veículos: repositórios em memória. Nada toca em rede nem banco.
 * Todos os dados são fictícios (R28).
 */

import { randomUUID } from 'node:crypto';
import type {
  ClienteRegistro,
  DadosAlteracaoCliente,
  DadosNovoCliente,
  FiltrosClientes,
  RepositorioClientes,
} from '../../src/modules/clientes/repository.js';
import type {
  DadosAlteracaoVeiculo,
  DadosNovoVeiculo,
  FiltrosVeiculos,
  RepositorioVeiculos,
  Validacao,
  VeiculoRegistro,
} from '../../src/modules/veiculos/repository.js';
import type {
  DadosAlteracaoPeca,
  DadosEntrada,
  DadosNovaPeca,
  FiltrosPecas,
  MovimentacaoRegistro,
  PecaRegistro,
  RepositorioPecas,
} from '../../src/modules/pecas/repository.js';
import type {
  DadosAlteracaoServico,
  DadosNovoServico,
  FiltrosServicos,
  RepositorioServicos,
  ServicoRegistro,
} from '../../src/modules/servicos/repository.js';
import type {
  AberturaDeOs,
  FiltrosOs,
  GravacaoDeDiagnostico,
  ValidacaoDeEstado,
  OsRegistro,
  RepositorioOs,
  RespostaDoCliente,
  SolicitacaoRegistro,
  SituacaoDoComplemento,
  SituacaoDaConfirmacao,
  SituacaoDoOrcamento,
  ValidacaoDeAbertura,
} from '../../src/modules/os/repository.js';
import type {
  Autorizacao,
  ItemDoCatalogo,
  ItemPedido,
  Orcamento,
  Solicitacao,
} from '../../src/modules/os/orcamento.js';
import { Prisma } from '../../src/shared/db/prisma.js';

export function cliente(parcial: Partial<ClienteRegistro> = {}): ClienteRegistro {
  return {
    id: randomUUID(),
    nome: 'Maria Souza',
    documento: '52998224725',
    telefone: '(11) 91234-5678',
    email: null,
    endereco: null,
    ativo: true,
    ...parcial,
  };
}

export function veiculo(parcial: Partial<VeiculoRegistro> = {}): VeiculoRegistro {
  return {
    id: randomUUID(),
    clienteId: randomUUID(),
    placa: 'ABC1234',
    marca: 'Fiat',
    modelo: 'Uno',
    ano: 2015,
    cor: null,
    quilometragem: 80000,
    ativo: true,
    ...parcial,
  };
}

export function servico(parcial: Partial<ServicoRegistro> = {}): ServicoRegistro {
  return {
    id: randomUUID(),
    codigo: 'SRV-001',
    descricao: 'Troca de óleo',
    valorCentavos: 8000,
    tempoEstimadoMin: 30,
    ativo: true,
    ...parcial,
  };
}

export function peca(parcial: Partial<PecaRegistro> = {}): PecaRegistro {
  return {
    id: randomUUID(),
    codigo: 'PC-001',
    descricao: 'Filtro de óleo',
    precoCentavos: 4590,
    saldo: 0,
    estoqueMinimo: 5,
    ativo: true,
    ...parcial,
  };
}

function violacaoDeUnicidade(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: 'teste',
  });
}

export class ClientesEmMemoria implements RepositorioClientes {
  readonly dados = new Map<string, ClienteRegistro>();
  /** Clientes que têm OS em andamento (a tabela de OS só ganha dados na feature 007). */
  readonly comOsAtiva = new Set<string>();
  /** Simula outra requisição que gravou o mesmo documento entre a checagem e a escrita. */
  concorrenciaNoDocumento: ClienteRegistro | undefined;

  constructor(iniciais: ClienteRegistro[] = []) {
    for (const c of iniciais) this.dados.set(c.id, c);
  }

  async buscarPorId(id: string) {
    return this.dados.get(id) ?? null;
  }

  async buscarPorDocumento(documento: string) {
    return [...this.dados.values()].find((c) => c.documento === documento) ?? null;
  }

  async listar(f: FiltrosClientes) {
    const q = f.q?.toLowerCase();
    const digitos = f.q && /^[\d.\-/\s]+$/.test(f.q) ? f.q.replace(/\D/g, '') : '';
    const filtrados = [...this.dados.values()]
      .filter((c) =>
        q
          ? c.nome.toLowerCase().includes(q) || (digitos !== '' && c.documento.includes(digitos))
          : true,
      )
      .sort((a, b) => a.nome.localeCompare(b.nome));
    const inicio = (f.pagina - 1) * f.limite;
    return { itens: filtrados.slice(inicio, inicio + f.limite), total: filtrados.length };
  }

  async criar(dados: DadosNovoCliente) {
    if (this.concorrenciaNoDocumento) {
      this.dados.set(this.concorrenciaNoDocumento.id, this.concorrenciaNoDocumento);
      this.concorrenciaNoDocumento = undefined;
      throw violacaoDeUnicidade();
    }
    const novo = cliente(dados);
    this.dados.set(novo.id, novo);
    return novo;
  }

  async atualizar(id: string, dados: DadosAlteracaoCliente) {
    const atual = this.dados.get(id);
    if (!atual) throw new Error('não existe');
    const novo = { ...atual, ...dados };
    this.dados.set(id, novo);
    return novo;
  }

  async ativar(id: string) {
    const ativo = { ...this.dados.get(id)!, ativo: true };
    this.dados.set(id, ativo);
    return ativo;
  }

  async inativarSemOsAtiva(id: string) {
    if (this.comOsAtiva.has(id)) return null;
    const inativo = { ...this.dados.get(id)!, ativo: false };
    this.dados.set(id, inativo);
    return inativo;
  }
}

export class VeiculosEmMemoria implements RepositorioVeiculos {
  readonly dados = new Map<string, VeiculoRegistro>();
  concorrenciaNaPlaca: VeiculoRegistro | undefined;
  readonly clientesInativos = new Set<string>();
  readonly comOsAtiva = new Set<string>();

  constructor(iniciais: VeiculoRegistro[] = []) {
    for (const v of iniciais) this.dados.set(v.id, v);
  }

  async buscarPorId(id: string) {
    return this.dados.get(id) ?? null;
  }

  async buscarPorPlaca(placa: string) {
    return [...this.dados.values()].find((v) => v.placa === placa) ?? null;
  }

  async listar(f: FiltrosVeiculos) {
    const filtrados = [...this.dados.values()]
      .filter((v) => (f.clienteId ? v.clienteId === f.clienteId : true))
      .filter((v) => (f.placa ? v.placa.includes(f.placa) : true))
      .sort((a, b) => a.placa.localeCompare(b.placa));
    const inicio = (f.pagina - 1) * f.limite;
    return { itens: filtrados.slice(inicio, inicio + f.limite), total: filtrados.length };
  }

  async criar(dados: DadosNovoVeiculo, validar: Validacao) {
    validar({
      clienteAtivo: !this.clientesInativos.has(dados.clienteId),
      veiculoComOsAtiva: false,
    });
    if (this.concorrenciaNaPlaca) {
      this.dados.set(this.concorrenciaNaPlaca.id, this.concorrenciaNaPlaca);
      this.concorrenciaNaPlaca = undefined;
      throw violacaoDeUnicidade();
    }
    const novo = veiculo(dados);
    this.dados.set(novo.id, novo);
    return novo;
  }

  private mudar(id: string, mudanca: Partial<VeiculoRegistro>) {
    const atual = this.dados.get(id);
    if (!atual) throw new Error('não existe');
    const novo = { ...atual, ...mudanca };
    this.dados.set(id, novo);
    return novo;
  }

  async atualizar(id: string, dados: DadosAlteracaoVeiculo) {
    return this.mudar(id, dados);
  }

  async transferir(id: string, clienteId: string, validar: Validacao) {
    validar({
      clienteAtivo: !this.clientesInativos.has(clienteId),
      veiculoComOsAtiva: this.comOsAtiva.has(id),
    });
    return this.mudar(id, { clienteId });
  }

  async inativar(id: string, validar: (comOsAtiva: boolean) => void) {
    validar(this.comOsAtiva.has(id));
    return this.mudar(id, { ativo: false });
  }

  async ativar(id: string) {
    return this.mudar(id, { ativo: true });
  }
}

export class ServicosEmMemoria implements RepositorioServicos {
  readonly dados = new Map<string, ServicoRegistro>();
  concorrenciaNoCodigo: ServicoRegistro | undefined;

  constructor(iniciais: ServicoRegistro[] = []) {
    for (const s of iniciais) this.dados.set(s.id, s);
  }

  async buscarPorId(id: string) {
    return this.dados.get(id) ?? null;
  }

  async buscarPorCodigo(codigo: string) {
    return [...this.dados.values()].find((s) => s.codigo === codigo) ?? null;
  }

  async listar(f: FiltrosServicos) {
    const q = f.q?.toLowerCase();
    const filtrados = [...this.dados.values()]
      .filter((s) => (f.ativo === undefined ? true : s.ativo === f.ativo))
      .filter((s) =>
        q ? s.codigo.toLowerCase().includes(q) || s.descricao.toLowerCase().includes(q) : true,
      )
      .sort((a, b) => a.descricao.localeCompare(b.descricao));
    const inicio = (f.pagina - 1) * f.limite;
    return { itens: filtrados.slice(inicio, inicio + f.limite), total: filtrados.length };
  }

  async criar(dados: DadosNovoServico) {
    if (this.concorrenciaNoCodigo) {
      this.dados.set(this.concorrenciaNoCodigo.id, this.concorrenciaNoCodigo);
      this.concorrenciaNoCodigo = undefined;
      throw violacaoDeUnicidade();
    }
    const novo = servico(dados);
    this.dados.set(novo.id, novo);
    return novo;
  }

  async atualizar(id: string, dados: DadosAlteracaoServico) {
    const atual = this.dados.get(id);
    if (!atual) throw new Error('não existe');
    const novo = { ...atual, ...dados };
    this.dados.set(id, novo);
    return novo;
  }

  async inativar(id: string) {
    const inativo = { ...this.dados.get(id)!, ativo: false };
    this.dados.set(id, inativo);
    return inativo;
  }
}

export class PecasEmMemoria implements RepositorioPecas {
  readonly dados = new Map<string, PecaRegistro>();
  readonly razao: MovimentacaoRegistro[] = [];
  concorrenciaNoCodigo: PecaRegistro | undefined;

  constructor(iniciais: PecaRegistro[] = []) {
    for (const p of iniciais) this.dados.set(p.id, p);
  }

  async buscarPorId(id: string) {
    return this.dados.get(id) ?? null;
  }

  async buscarPorCodigo(codigo: string) {
    return [...this.dados.values()].find((p) => p.codigo === codigo) ?? null;
  }

  async listar(f: FiltrosPecas) {
    const q = f.q?.toLowerCase();
    const filtradas = [...this.dados.values()]
      .filter((p) => (f.ativo === undefined ? true : p.ativo === f.ativo))
      .filter((p) =>
        f.abaixoDoMinimo === undefined
          ? true
          : f.abaixoDoMinimo
            ? p.ativo && p.saldo < p.estoqueMinimo
            : p.saldo >= p.estoqueMinimo,
      )
      .filter((p) =>
        q ? p.codigo.toLowerCase().includes(q) || p.descricao.toLowerCase().includes(q) : true,
      )
      .sort((a, b) => a.descricao.localeCompare(b.descricao));
    const inicio = (f.pagina - 1) * f.limite;
    return { itens: filtradas.slice(inicio, inicio + f.limite), total: filtradas.length };
  }

  async criar(dados: DadosNovaPeca) {
    if (this.concorrenciaNoCodigo) {
      this.dados.set(this.concorrenciaNoCodigo.id, this.concorrenciaNoCodigo);
      this.concorrenciaNoCodigo = undefined;
      throw violacaoDeUnicidade();
    }
    const nova = peca({ ...dados, saldo: 0 });
    this.dados.set(nova.id, nova);
    return nova;
  }

  async atualizar(id: string, dados: DadosAlteracaoPeca) {
    const atual = this.dados.get(id);
    if (!atual) throw new Error('não existe');
    const nova = { ...atual, ...dados };
    this.dados.set(id, nova);
    return nova;
  }

  async inativar(id: string) {
    const inativa = { ...this.dados.get(id)!, ativo: false };
    this.dados.set(id, inativa);
    return inativa;
  }

  async registrarEntrada(pecaId: string, d: DadosEntrada) {
    const atual = this.dados.get(pecaId)!;
    const peca = { ...atual, saldo: atual.saldo + d.quantidade };
    this.dados.set(pecaId, peca);
    const movimentacao: MovimentacaoRegistro = {
      id: randomUUID(),
      pecaId,
      tipo: 'ENTRADA',
      quantidade: d.quantidade,
      custoUnitarioCentavos: d.custoUnitarioCentavos,
      documentoOrigem: d.documentoOrigem,
      osId: null,
      usuarioId: d.usuarioId,
      criadoEm: new Date('2026-12-01T12:00:00Z'),
    };
    this.razao.unshift(movimentacao);
    return { peca, movimentacao };
  }

  async listarMovimentacoes(pecaId: string, p: { pagina: number; limite: number }) {
    const todas = this.razao.filter((m) => m.pecaId === pecaId);
    const inicio = (p.pagina - 1) * p.limite;
    return { itens: todas.slice(inicio, inicio + p.limite), total: todas.length };
  }
}

/** OS em memória, apoiada nos mesmos clientes e veículos dos outros dublês. */
type PedidoFalso = Omit<SolicitacaoRegistro, 'orcamento' | 'aberto' | 'complementoNumero'> & {
  complementoId?: string | undefined;
};

export class OsEmMemoria implements RepositorioOs {
  /** Saldo por peça; o que não estiver aqui não tem estoque. */
  saldos = new Map<string, number>();

  private comPecas(os: OsRegistro, usadas: PecaUsada[]): OsRegistro {
    const aprovados = [os.orcamento, ...(os.complementos ?? [])].filter(
      (o, i) => o && (i === 0 || (o as { situacao?: string }).situacao === 'APROVADO'),
    );
    const nova = {
      ...os,
      pecasUsadas: usadas,
      pecasAprovadas: pecasAprovadas(
        aprovados.flatMap((o) => o!.itens),
        usadas,
      ),
    };
    this.dados.set(os.id, nova);
    return nova;
  }

  async concluir(
    osId: string,
    usuarioId: string,
    _agora: Date,
    validar: (estado: OsRegistro['status'] | null, pendente: boolean) => void,
  ) {
    const pendente = !!this.dados.get(osId)?.complementos?.some((c) => c.situacao === 'PEDIDO');
    const nova = this.mudar(osId, 'CONCLUIDA', usuarioId, (e) => validar(e, pendente));
    this.avisos.push('OS_CONCLUIDA');
    return nova;
  }

  private total(osId: string) {
    const os = this.dados.get(osId);
    return totalAPagar(os?.orcamento, os?.complementos ?? []);
  }

  async entregar(
    osId: string,
    pagamentos: Pagamento[],
    usuarioId: string,
    agora: Date,
    validar: (estado: OsRegistro['status'] | null, total: number) => void,
  ) {
    const total = this.total(osId);
    const nova = this.mudar(osId, 'ENTREGUE', usuarioId, (e) => validar(e, total));
    const paga = { ...nova, pagamentos: pagamentos.map((p) => ({ ...p, criadoEm: agora })) };
    this.dados.set(osId, paga);
    return paga;
  }

  async cancelar(
    osId: string,
    { motivo, naoDevolver }: { motivo: string; naoDevolver: NaoDevolvida[] },
    usuarioId: string,
    _agora: Date,
    validar: (estado: OsRegistro['status'] | null, lancados: string[]) => void,
  ) {
    const usadas = this.dados.get(osId)?.pecasUsadas ?? [];
    const nova = this.mudar(osId, 'CANCELADA', usuarioId, (e) =>
      validar(
        e,
        usadas.map((u) => u.id),
      ),
    );
    for (const u of usadas) {
      if (!naoDevolver.some((n) => n.pecaUsadaId === u.id)) {
        this.saldos.set(u.pecaId, (this.saldos.get(u.pecaId) ?? 0) + u.quantidade);
      }
    }
    const cancelada = { ...nova, pecasUsadas: [], motivoCancelamento: motivo };
    this.dados.set(osId, cancelada);
    return cancelada;
  }

  async lancarPeca(
    osId: string,
    { pecaId, quantidade }: { pecaId: string; quantidade: number },
    _usuarioId: string,
    agora: Date,
    validar: (estado: OsRegistro['status'] | null, aprovadas: PecaAprovada[]) => PecaAprovada,
  ) {
    const os = this.dados.get(osId);
    const atual = os && this.comPecas(os, os.pecasUsadas ?? []);
    const { valorUnitarioCentavos, descricao } = validar(
      atual?.status ?? null,
      atual?.pecasAprovadas ?? [],
    );
    const saldo = this.saldos.get(pecaId) ?? 0;
    if (saldo < quantidade) {
      this.avisos.push('SALDO_INSUFICIENTE');
      return null;
    }
    this.saldos.set(pecaId, saldo - quantidade);
    return this.comPecas(atual!, [
      ...atual!.pecasUsadas!,
      {
        id: randomUUID(),
        pecaId,
        descricao,
        quantidade,
        valorUnitarioCentavos,
        mecanicoNome: 'Mecânico',
        criadoEm: agora,
      },
    ]);
  }

  async estornarPeca(
    osId: string,
    pecaUsadaId: string,
    _usuarioId: string,
    validar: (estado: OsRegistro['status'] | null, l: { estornada: boolean } | null) => void,
  ) {
    const os = this.dados.get(osId);
    const alvo = os?.pecasUsadas?.find((u) => u.id === pecaUsadaId);
    validar(os?.status ?? null, alvo ? { estornada: false } : null);
    this.saldos.set(alvo!.pecaId, (this.saldos.get(alvo!.pecaId) ?? 0) + alvo!.quantidade);
    return this.comPecas(
      os!,
      os!.pecasUsadas!.filter((u) => u.id !== pecaUsadaId),
    );
  }

  readonly dados = new Map<string, OsRegistro>();
  readonly transicoes: { osId: string; para: string; usuarioId: string }[] = [];
  catalogo: ItemDoCatalogo[] = [];
  autorizacoes: Autorizacao[] = [];
  pedidos: PedidoFalso[] = [];
  readonly avisos: string[] = [];

  constructor(
    private readonly clientes: ClientesEmMemoria,
    private readonly veiculos: VeiculosEmMemoria,
  ) {}

  async abrir(a: AberturaDeOs, validar: ValidacaoDeAbertura) {
    const dono = this.clientes.dados.get(a.clienteId) ?? null;
    const carro = this.veiculos.dados.get(a.veiculoId) ?? null;
    const osAtiva =
      [...this.dados.values()].find(
        (o) => o.veiculo.id === a.veiculoId && !['ENTREGUE', 'CANCELADA'].includes(o.status),
      ) ?? null;
    validar({ cliente: dono, veiculo: carro, osAtiva });
    const nova: OsRegistro = {
      id: randomUUID(),
      numero: this.dados.size + 1,
      status: 'ABERTA',
      queixa: a.queixa,
      quilometragemEntrada: a.quilometragemEntrada,
      abertaEm: a.abertaEm,
      cliente: {
        id: dono!.id,
        nome: dono!.nome,
        documento: dono!.documento,
        telefone: dono!.telefone,
      },
      veiculo: { id: carro!.id, placa: carro!.placa, marca: carro!.marca, modelo: carro!.modelo },
    };
    this.dados.set(nova.id, nova);
    this.transicoes.push({ osId: nova.id, para: 'ABERTA', usuarioId: a.usuarioId });
    if (a.quilometragemEntrada > carro!.quilometragem) {
      this.veiculos.dados.set(carro!.id, { ...carro!, quilometragem: a.quilometragemEntrada });
    }
    this.veiculos.comOsAtiva.add(a.veiculoId);
    this.clientes.comOsAtiva.add(a.clienteId);
    return nova;
  }

  async diagnosticar(g: GravacaoDeDiagnostico, validar: ValidacaoDeEstado) {
    const atual = this.dados.get(g.osId);
    validar(atual?.status ?? null, this.catalogo);
    const nova: OsRegistro = {
      ...atual!,
      status: g.finalizar ? 'DIAGNOSTICADA' : atual!.status,
      diagnostico: {
        texto: g.texto,
        finalizado: g.finalizar,
        itens: g.itens.map((i) => {
          const c = this.catalogo.find((x) => x.tipo === i.tipo && x.id === i.id)!;
          return { ...i, descricao: c.descricao, valorUnitarioCentavos: c.valorCentavos };
        }),
      },
    };
    this.dados.set(nova.id, nova);
    if (g.finalizar) {
      this.transicoes.push({ osId: nova.id, para: 'DIAGNOSTICADA', usuarioId: g.mecanicoId });
    }
    return nova;
  }

  readonly respostas: RespostaDoCliente[] = [];

  private mudar(
    osId: string,
    para: OsRegistro['status'],
    usuarioId: string,
    validar: (estado: OsRegistro['status'] | null) => void,
  ) {
    const atual = this.dados.get(osId);
    validar(atual?.status ?? null);
    const nova: OsRegistro = { ...atual!, status: para };
    this.dados.set(osId, nova);
    this.transicoes.push({ osId, para, usuarioId });
    return nova;
  }

  async responderOrcamento(
    osId: string,
    resposta: RespostaDoCliente,
    usuarioId: string,
    _agora: Date,
    validar: (estado: OsRegistro['status'] | null, totalCentavos: number | null) => void,
  ) {
    const para = resposta.resultado === 'APROVADA' ? 'APROVADA' : 'CANCELADA';
    const total = this.dados.get(osId)?.orcamento?.totalCentavos ?? null;
    const nova = this.mudar(osId, para, usuarioId, (estado) => validar(estado, total));
    this.respostas.push(resposta);
    return nova;
  }

  async revisarOrcamento(
    osId: string,
    usuarioId: string,
    _agora: Date,
    validar: (estado: OsRegistro['status'] | null) => void,
  ) {
    return this.mudar(osId, 'DIAGNOSTICADA', usuarioId, validar);
  }

  private alvo(osId: string, complementoId?: string) {
    const os = this.dados.get(osId);
    const complemento = os?.complementos?.find((c) => c.id === complementoId) ?? null;
    return { os, complemento, orcamento: complementoId ? complemento : (os?.orcamento ?? null) };
  }

  private registro(p: PedidoFalso): SolicitacaoRegistro {
    const { os, complemento, orcamento } = this.alvo(p.osId, p.complementoId);
    const aberto = p.complementoId
      ? complemento?.situacao === 'PEDIDO' && os?.status === 'EM_EXECUCAO'
      : os?.status === 'DIAGNOSTICADA';
    return { ...p, orcamento: orcamento!, aberto, complementoNumero: complemento?.numero ?? 0 };
  }

  async solicitarDesconto(
    osId: string,
    _atendenteId: string,
    validar: (s: SituacaoDaConfirmacao & { pedidos: Solicitacao[]; pendente: boolean }) => void,
    complementoId?: string,
  ) {
    const { os, complemento, orcamento } = this.alvo(osId, complementoId);
    const pedidos = this.pedidos.filter(
      (p) => p.osId === osId && p.complementoId === complementoId,
    );
    validar({
      estado: os?.status ?? null,
      orcamento,
      autorizacoes: pedidos,
      pedidos,
      pendente: complemento?.situacao === 'PEDIDO',
    });
    this.pedidos.push({
      id: randomUUID(),
      osId,
      complementoId,
      osNumero: os!.numero,
      atendenteNome: 'Atendente',
      status: 'PENDENTE',
      subtotalCentavosRef: orcamento!.subtotalCentavos,
      descontoSolicitadoCentavos: orcamento!.descontoCentavos,
      descontoAutorizadoCentavos: null,
      criadoEm: new Date(),
    });
    this.avisos.push('DESCONTO_PENDENTE');
    return os!;
  }

  async listarSolicitacoes() {
    const itens = this.pedidos.map((p) => this.registro(p));
    return { itens, total: itens.length };
  }

  async decidirDesconto(
    id: string,
    _gerenteId: string,
    _agora: Date,
    decidir: (p: SolicitacaoRegistro | null) => number | null,
  ) {
    const pedido = this.pedidos.find((p) => p.id === id);
    const autorizado = decidir(pedido ? this.registro(pedido) : null);
    pedido!.status = autorizado === null ? 'RECUSADA' : 'APROVADA';
    pedido!.descontoAutorizadoCentavos = autorizado;
    if (autorizado !== null) {
      const { orcamento } = this.alvo(pedido!.osId, pedido!.complementoId);
      orcamento!.descontoCentavos = autorizado;
      orcamento!.totalCentavos = orcamento!.subtotalCentavos - autorizado;
    }
    this.autorizacoes = this.pedidos;
    this.avisos.push('DESCONTO_DECIDIDO');
    return this.registro(pedido!);
  }

  async iniciarExecucao(
    osId: string,
    usuarioId: string,
    _agora: Date,
    validar: (estado: OsRegistro['status'] | null) => void,
  ) {
    return this.mudar(osId, 'EM_EXECUCAO', usuarioId, validar);
  }

  async anotar(
    osId: string,
    texto: string,
    _usuarioId: string,
    agora: Date,
    validar: (estado: OsRegistro['status'] | null) => void,
  ) {
    const os = this.dados.get(osId);
    validar(os?.status ?? null);
    const observacao = { texto, autorNome: 'Mecânico', criadoEm: agora };
    const nova = { ...os!, observacoes: [...(os!.observacoes ?? []), observacao] };
    this.dados.set(osId, nova);
    return nova;
  }

  async pedirComplemento(
    osId: string,
    pedido: { texto: string; itens: ItemPedido[] },
    montar: (s: {
      estado: OsRegistro['status'] | null;
      catalogo: ItemDoCatalogo[];
      temPendente: boolean;
    }) => Orcamento,
  ) {
    const os = this.dados.get(osId);
    const anteriores = os?.complementos ?? [];
    const orcamento = montar({
      estado: os?.status ?? null,
      catalogo: this.catalogo,
      temPendente: anteriores.some((c) => c.situacao === 'PEDIDO'),
    });
    const complemento = {
      ...orcamento,
      id: randomUUID(),
      numero: anteriores.length + 1,
      situacao: 'PEDIDO' as const,
      pedido: pedido.texto,
    };
    const nova = { ...os!, complementos: [...anteriores, complemento] };
    this.dados.set(osId, nova);
    this.avisos.push('COMPLEMENTO_PEDIDO');
    return nova;
  }

  async revisarComplemento(
    osId: string,
    complementoId: string,
    _pedidos: ItemPedido[],
    montar: (s: SituacaoDoComplemento) => Orcamento,
  ) {
    const { os, complemento } = this.alvo(osId, complementoId);
    const orcamento = montar({
      estado: os?.status ?? null,
      complemento,
      catalogo: this.catalogo,
      autorizacoes: [],
    });
    Object.assign(complemento!, orcamento);
    return os!;
  }

  async responderComplemento(
    osId: string,
    complementoId: string,
    resposta: RespostaDoCliente,
    _usuarioId: string,
    _agora: Date,
    validar: (s: SituacaoDoComplemento) => void,
  ) {
    const { os, complemento } = this.alvo(osId, complementoId);
    validar({
      estado: os?.status ?? null,
      complemento,
      catalogo: [],
      autorizacoes: this.pedidos.filter((p) => p.complementoId === complementoId),
    });
    complemento!.situacao = resposta.resultado === 'APROVADA' ? 'APROVADO' : 'RECUSADO';
    this.respostas.push(resposta);
    return os!;
  }

  async orcar(osId: string, _pedidos: ItemPedido[], montar: (s: SituacaoDoOrcamento) => Orcamento) {
    const atual = this.dados.get(osId);
    const orcamento = montar({
      estado: atual?.status ?? null,
      anteriores: atual?.orcamento?.itens ?? [],
      catalogo: this.catalogo,
    });
    const nova = { ...atual!, orcamento };
    this.dados.set(osId, nova);
    return nova;
  }

  async confirmarOrcamento(
    osId: string,
    usuarioId: string,
    _agora: Date,
    validar: (s: SituacaoDaConfirmacao) => void,
  ) {
    const atual = this.dados.get(osId);
    validar({
      estado: atual?.status ?? null,
      orcamento: atual?.orcamento ?? null,
      autorizacoes: this.autorizacoes,
    });
    const nova: OsRegistro = { ...atual!, status: 'AGUARDANDO_APROVACAO' };
    this.dados.set(osId, nova);
    this.transicoes.push({ osId, para: nova.status, usuarioId });
    return nova;
  }

  async buscarPorId(id: string) {
    return this.dados.get(id) ?? null;
  }

  async historico(osId: string) {
    return this.transicoes
      .filter((t) => t.osId === osId)
      .map((t) => ({
        de: null,
        para: t.para as OsRegistro['status'],
        usuarioNome: 'Usuário de teste',
        motivo: null,
        criadoEm: new Date('2026-12-09T12:00:00Z'),
      }));
  }

  async listar(f: FiltrosOs) {
    const filtradas = [...this.dados.values()]
      .filter((o) => (f.estados ? f.estados.includes(o.status) : true))
      .filter((o) => (f.numero ? o.numero === f.numero : true))
      .sort((a, b) => b.numero - a.numero);
    const inicio = (f.pagina - 1) * f.limite;
    return { itens: filtradas.slice(inicio, inicio + f.limite), total: filtradas.length };
  }
}
