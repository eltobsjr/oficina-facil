/**
 * Ciclo completo de uma OS, de ABERTA a ENTREGUE, pela API em execução (usado pelo smoke.sh).
 *
 * Cria contas e cadastros fictícios (R28), percorre o fluxo com o perfil certo em cada passo e
 * apaga, no fim, só o que criou. Recusa rodar se já houver cliente no banco (regra R19).
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

dotenv.config({ quiet: true });

function obrigatoria(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Variável ausente: ${nome}`);
  return valor;
}

const API = `${process.env['API_URL'] ?? 'http://localhost:3000'}/api/v1`;
const semSessao = { auth: { autoRefreshToken: false, persistSession: false } };
const admin = createClient(
  obrigatoria('SUPABASE_URL'),
  obrigatoria('SUPABASE_SERVICE_ROLE_KEY'),
  semSessao,
);
const banco = new pg.Client({ connectionString: obrigatoria('DIRECT_URL') });

type Perfil = 'ATENDENTE' | 'MECANICO' | 'ALMOXARIFE' | 'GERENTE';
type Corpo = Record<string, unknown>;

const usuarios: string[] = [];
const criados = { cliente: '', veiculo: '', servico: '', peca: '', os: '' };

async function entrarComo(perfil: Perfil): Promise<string> {
  const email = `smoke-${randomUUID()}@teste.local`;
  const senha = randomBytes(24).toString('base64url');
  const criado = await admin.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
  });
  const id = criado.data.user?.id;
  if (!id) throw new Error(`Conta ${perfil} não criada: ${criado.error?.message}`);
  usuarios.push(id);
  await banco.query(
    'INSERT INTO perfis (usuario_id, nome, email, perfil) VALUES ($1, $2, $3, $4)',
    [id, `Smoke ${perfil}`, email, perfil],
  );

  const app = createClient(
    obrigatoria('SUPABASE_URL'),
    obrigatoria('SUPABASE_PUBLISHABLE_KEY'),
    semSessao,
  );
  const sessao = await app.auth.signInWithPassword({ email, password: senha });
  const token = sessao.data.session?.access_token;
  if (!token) throw new Error(`Login ${perfil} falhou: ${sessao.error?.message}`);
  return token;
}

async function chamar(
  token: string,
  metodo: 'GET' | 'POST' | 'PUT',
  caminho: string,
  corpo?: Corpo,
): Promise<Corpo> {
  const resposta = await fetch(`${API}${caminho}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(corpo ? { body: JSON.stringify(corpo) } : {}),
    signal: AbortSignal.timeout(30_000),
  });
  const dados = (await resposta.json().catch(() => ({}))) as Corpo;
  if (!resposta.ok) {
    throw new Error(`${metodo} ${caminho} -> ${resposta.status} ${JSON.stringify(dados)}`);
  }
  return dados;
}

function conferir(descricao: string, obtido: unknown, esperado: unknown): void {
  if (obtido !== esperado) {
    throw new Error(`${descricao}: esperado ${String(esperado)}, obtido ${String(obtido)}`);
  }
  console.log(`  ok   ${descricao}`);
}

async function ciclo(): Promise<void> {
  const atendente = await entrarComo('ATENDENTE');
  const mecanico = await entrarComo('MECANICO');
  const almoxarife = await entrarComo('ALMOXARIFE');
  const gerente = await entrarComo('GERENTE');
  const marca = randomBytes(4).toString('hex').toUpperCase();

  const servico = await chamar(gerente, 'POST', '/servicos', {
    codigo: `SMK-S${marca}`,
    descricao: 'Serviço de smoke',
    valorCentavos: 8000,
    tempoEstimadoMin: 30,
  });
  criados.servico = String(servico['id']);
  const peca = await chamar(almoxarife, 'POST', '/pecas', {
    codigo: `SMK-P${marca}`,
    descricao: 'Peça de smoke',
    precoCentavos: 4500,
    estoqueMinimo: 0,
  });
  criados.peca = String(peca['id']);
  await chamar(almoxarife, 'POST', `/pecas/${criados.peca}/entradas`, {
    quantidade: 3,
    custoUnitarioCentavos: 2000,
    documentoOrigem: 'NF smoke',
  });

  const cliente = await chamar(atendente, 'POST', '/clientes', {
    nome: 'Cliente de Smoke',
    documento: '52998224725',
    telefone: '11900000000',
  });
  criados.cliente = String(cliente['id']);
  const veiculo = await chamar(atendente, 'POST', `/clientes/${criados.cliente}/veiculos`, {
    placa: 'SMK0A00',
    marca: 'Fiat',
    modelo: 'Uno',
    ano: 2015,
    quilometragem: 80000,
  });
  criados.veiculo = String(veiculo['id']);

  const aberta = await chamar(atendente, 'POST', '/os', {
    clienteId: criados.cliente,
    veiculoId: criados.veiculo,
    queixa: 'Barulho no freio',
    quilometragemEntrada: 80100,
  });
  criados.os = String(aberta['id']);
  const os = `/os/${criados.os}`;
  conferir('OS aberta', aberta['status'], 'ABERTA');

  const itens = [
    { tipo: 'SERVICO', id: criados.servico, quantidade: 1 },
    { tipo: 'PECA', id: criados.peca, quantidade: 2 },
  ];
  const diagnosticada = await chamar(mecanico, 'POST', `${os}/diagnostico`, {
    texto: 'Pastilhas gastas',
    itens,
  });
  conferir('diagnóstico registrado', diagnosticada['status'], 'DIAGNOSTICADA');

  await chamar(atendente, 'PUT', `${os}/orcamento`, { itens, descontoCentavos: 0 });
  const orcada = await chamar(atendente, 'POST', `${os}/orcamento/confirmar`);
  conferir('orçamento confirmado', orcada['status'], 'AGUARDANDO_APROVACAO');

  const aprovada = await chamar(atendente, 'POST', `${os}/aprovacao`, {
    resultado: 'APROVADA',
    canal: 'BALCAO',
    totalCentavos: 17000,
  });
  conferir('cliente aprovou', aprovada['status'], 'APROVADA');

  const emExecucao = await chamar(mecanico, 'POST', `${os}/execucao`);
  conferir('execução iniciada', emExecucao['status'], 'EM_EXECUCAO');
  await chamar(mecanico, 'POST', `${os}/pecas-usadas`, {
    pecaId: criados.peca,
    quantidade: 2,
  });
  const saldo = await chamar(almoxarife, 'GET', `/pecas/${criados.peca}`);
  conferir('estoque baixado', saldo['saldo'], 1);

  const concluida = await chamar(mecanico, 'POST', `${os}/concluir`);
  conferir('OS concluída', concluida['status'], 'CONCLUIDA');
  conferir('total a pagar', concluida['totalAPagarCentavos'], 17000);

  const entregue = await chamar(atendente, 'POST', `${os}/entregar`, {
    pagamentos: [
      { forma: 'PIX', valorCentavos: 10000 },
      { forma: 'DINHEIRO', valorCentavos: 7000 },
    ],
  });
  conferir('OS entregue e paga', entregue['status'], 'ENTREGUE');

  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const faturado = await chamar(gerente, 'GET', `/faturamento?de=${hoje}&ate=${hoje}`);
  conferir('faturamento soma o pagamento', faturado['totalCentavos'], 17000);
}

async function limpar(): Promise<void> {
  // Movimentações, pagamentos e histórico são só de inserção: o gatilho é desligado nesta sessão.
  await banco.query('BEGIN');
  await banco.query('SET LOCAL session_replication_role = replica');
  if (criados.os) {
    const doOrcamento = 'orcamento_id IN (SELECT id FROM orcamentos WHERE os_id = $1)';
    await banco.query(`DELETE FROM itens_orcamento WHERE ${doOrcamento}`, [criados.os]);
    await banco.query(`DELETE FROM autorizacoes_desconto WHERE ${doOrcamento}`, [criados.os]);
    await banco.query(
      'DELETE FROM itens_diagnostico WHERE diagnostico_id IN (SELECT id FROM diagnosticos WHERE os_id = $1)',
      [criados.os],
    );
    for (const tabela of [
      'avisos',
      'aprovacoes',
      'pagamentos',
      'pecas_usadas',
      'observacoes',
      'historico_transicoes',
      'diagnosticos',
      'orcamentos',
    ]) {
      await banco.query(`DELETE FROM ${tabela} WHERE os_id = $1`, [criados.os]);
    }
    await banco.query('DELETE FROM ordens_servico WHERE id = $1', [criados.os]);
  }
  if (criados.peca) {
    await banco.query('DELETE FROM avisos WHERE peca_id = $1', [criados.peca]);
    await banco.query('DELETE FROM movimentacoes_estoque WHERE peca_id = $1', [criados.peca]);
    await banco.query('DELETE FROM pecas WHERE id = $1', [criados.peca]);
  }
  if (criados.servico) await banco.query('DELETE FROM servicos WHERE id = $1', [criados.servico]);
  if (criados.veiculo) await banco.query('DELETE FROM veiculos WHERE id = $1', [criados.veiculo]);
  if (criados.cliente) await banco.query('DELETE FROM clientes WHERE id = $1', [criados.cliente]);
  await banco.query('DELETE FROM perfis WHERE usuario_id = ANY($1)', [usuarios]);
  await banco.query('COMMIT');
  for (const id of usuarios) await admin.auth.admin.deleteUser(id);
}

await banco.connect();
try {
  const clientes = await banco.query<{ n: number }>('SELECT count(*)::int AS n FROM clientes');
  if (clientes.rows[0]?.n !== 0) {
    throw new Error('O banco já tem clientes: o ciclo só roda em banco sem dados (regra R19).');
  }
  try {
    await ciclo();
  } finally {
    await limpar();
    console.log('  ok   dados de prova apagados');
  }
} catch (erro) {
  console.error(`  FALHA ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exitCode = 1;
} finally {
  await banco.end();
}
