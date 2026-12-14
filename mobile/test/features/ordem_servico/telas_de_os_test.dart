import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:oficina_facil/core/network/api_exception.dart';
import 'package:oficina_facil/core/widgets/cartao_de_lista.dart';
import 'package:oficina_facil/features/clientes/presentation/providers/clientes_providers.dart';
import 'package:oficina_facil/features/autenticacao/domain/entities/usuario_sessao.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/execucao.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/orcamento.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/ordem_servico.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/resposta_do_cliente.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/status_ordem_servico.dart';
import 'package:oficina_facil/features/pecas/presentation/providers/pecas_providers.dart';
import 'package:oficina_facil/features/servicos/presentation/providers/servicos_providers.dart';
import 'package:oficina_facil/features/ordem_servico/presentation/providers/os_providers.dart';
import 'package:oficina_facil/features/veiculos/presentation/providers/veiculos_providers.dart';

import '../../helpers/abrir_app.dart';
import '../../helpers/autenticacao_falsa.dart';
import '../../helpers/campos.dart';
import '../../helpers/clientes_falso.dart';
import '../../helpers/os_falso.dart';
import '../../helpers/pecas_falso.dart';
import '../../helpers/servicos_falso.dart';
import '../../helpers/veiculos_falso.dart';

Future<void> _abrirLista(
  WidgetTester tester,
  OsFalso os, {
  ClientesFalso? clientes,
  VeiculosFalso? veiculos,
}) async {
  await abrirApp(
    tester,
    autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioAtendente),
    overrides: [
      osRepositoryProvider.overrideWithValue(os),
      clientesRepositoryProvider.overrideWithValue(
        clientes ?? ClientesFalso([cliente('c1', nome: 'Ana Lima')]),
      ),
      veiculosRepositoryProvider.overrideWithValue(
        veiculos ?? VeiculosFalso([veiculo('v1')]),
      ),
    ],
  );
  await tester.tap(find.widgetWithText(CartaoDeLista, 'OS'));
  await tester.pumpAndSettle();
}

Future<void> _escolherClienteEVeiculo(WidgetTester tester) async {
  await tocarBotao<FilledButton>(tester, 'Abrir OS');
  await tester.tap(find.text('Ana Lima'));
  await tester.pumpAndSettle();
  await tester.tap(find.text('ABC1234'));
  await tester.pumpAndSettle();
}

Future<void> _enviar(WidgetTester tester) async {
  final botao = find.widgetWithText(FilledButton, 'Abrir OS').last;
  await tester.ensureVisible(botao);
  await tester.tap(botao);
  await tester.pumpAndSettle();
}

Future<void> _preencher(WidgetTester tester, {String km = '81000'}) async {
  await tester.enterText(campoDeTexto('Queixa do cliente'), 'Freio');
  await tester.enterText(campoDeTexto('Quilometragem de entrada'), km);
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('CA07: lista as OS e abre o detalhe', (tester) async {
    await _abrirLista(tester, OsFalso([ordem('o1', documento: cpfAna)]));
    expect(find.text('OS 7 · ABC1234'), findsOneWidget);

    await tester.tap(find.text('OS 7 · ABC1234'));
    await tester.pumpAndSettle();
    expect(find.text('Barulho no freio'), findsOneWidget);
    expect(find.text('81000 km'), findsOneWidget);
  });

  testWidgets('CA01 e CA05: abre a OS com queixa e quilometragem', (
    tester,
  ) async {
    final os = OsFalso();
    await _abrirLista(tester, os);
    await _escolherClienteEVeiculo(tester);
    await _preencher(tester);
    await _enviar(tester);

    expect(os.aberturas.single.veiculoId, 'v1');
    expect(os.aberturas.single.quilometragemEntrada, 81000);
    expect(find.text('OS 8 aberta.'), findsOneWidget);
  });

  testWidgets('CA03 e CA09: sem queixa e quilometragem não envia', (
    tester,
  ) async {
    final os = OsFalso();
    await _abrirLista(tester, os);
    await _escolherClienteEVeiculo(tester);
    await _enviar(tester);

    expect(find.text('Descreva a queixa do cliente'), findsOneWidget);
    expect(find.text('Informe a quilometragem'), findsOneWidget);
    expect(os.aberturas, isEmpty);
  });

  testWidgets('CA02: mostra a OS que o veículo já tem', (tester) async {
    final os = OsFalso([ordem('o1')])
      ..falharNaProxima = const OsAtivaException(id: 'o1', numero: 7);
    await _abrirLista(tester, os);
    await _escolherClienteEVeiculo(tester);
    await _preencher(tester);
    await _enviar(tester);

    expect(find.textContaining('já tem a OS 7'), findsOneWidget);
    expect(find.text('Ver a OS 7'), findsOneWidget);
  });

  testWidgets('CA10: quilometragem menor avisa e deixa abrir', (tester) async {
    final os = OsFalso();
    await _abrirLista(tester, os);
    await _escolherClienteEVeiculo(tester);
    await _preencher(tester, km: '100');

    expect(find.textContaining('Menor que a registrada'), findsOneWidget);
    await _enviar(tester);
    expect(os.aberturas.single.quilometragemEntrada, 100);
  });

  testWidgets('CA04: cadastra o veículo e volta para a abertura', (
    tester,
  ) async {
    await _abrirLista(tester, OsFalso(), veiculos: VeiculosFalso([]));
    await tocarBotao<FilledButton>(tester, 'Abrir OS');
    await tester.tap(find.text('Ana Lima'));
    await tester.pumpAndSettle();
    await tocarBotao<OutlinedButton>(tester, 'Cadastrar veículo');

    await tester.enterText(campoDeTexto('Placa'), 'DEF5678');
    await tester.enterText(campoDeTexto('Marca'), 'VW');
    await tester.enterText(campoDeTexto('Modelo'), 'Gol');
    await tester.enterText(campoDeTexto('Ano'), '2018');
    await tester.enterText(campoDeTexto('Quilometragem'), '10');
    await tocarBotao<FilledButton>(tester, 'Salvar');

    expect(find.text('Queixa do cliente'), findsOneWidget);
    expect(find.text('DEF5678'), findsOneWidget);
  });

  Future<OsFalso> abrirDiagnostico(WidgetTester tester) async {
    final os = OsFalso([ordem('o1')]);
    await abrirApp(
      tester,
      autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioMecanico),
      overrides: [
        osRepositoryProvider.overrideWithValue(os),
        pecasRepositoryProvider.overrideWithValue(
          PecasFalso([peca('p1', descricao: 'Pastilha')]),
        ),
      ],
    );
    await tester.tap(find.widgetWithText(CartaoDeLista, 'OS'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('OS 7 · ABC1234'));
    await tester.pumpAndSettle();
    await tocarBotao<FilledButton>(tester, 'Diagnosticar');
    return os;
  }

  testWidgets('008 CA01 e CA03: exige texto e registra', (tester) async {
    final os = await abrirDiagnostico(tester);
    await tocarBotao<FilledButton>(tester, 'Registrar diagnóstico');
    expect(find.text('Descreva o diagnóstico'), findsOneWidget);
    expect(os.diagnosticos, isEmpty);

    await tester.enterText(campoDeTexto('Diagnóstico'), 'Pastilhas gastas');
    await tocarBotao<FilledButton>(tester, 'Registrar diagnóstico');
    expect(os.diagnosticos.single, ('o1', 'Pastilhas gastas', false));
  });

  testWidgets('008 CA04: guarda o rascunho', (tester) async {
    final os = await abrirDiagnostico(tester);
    await tester.enterText(campoDeTexto('Diagnóstico'), 'Ver freios');
    await tocarBotao<OutlinedButton>(tester, 'Salvar rascunho');
    expect(os.diagnosticos.single, ('o1', 'Ver freios', true));
  });

  Future<OsFalso> abrirOrcamento(
    WidgetTester tester, {
    int saldo = 10,
    List<ItemDoOrcamento> indicados = const [],
  }) async {
    final os = OsFalso([
      ordem(
        'o1',
        status: StatusOrdemServico.diagnosticada,
        itensDoDiagnostico: indicados,
      ),
    ]);
    await abrirApp(
      tester,
      autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioAtendente),
      overrides: [
        osRepositoryProvider.overrideWithValue(os),
        servicosRepositoryProvider.overrideWithValue(
          ServicosFalso([servico('s1', descricao: 'Revisão')]),
        ),
        pecasRepositoryProvider.overrideWithValue(
          PecasFalso([peca('p1', descricao: 'Pastilha', saldo: saldo)]),
        ),
      ],
    );
    await tester.tap(find.widgetWithText(CartaoDeLista, 'OS'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('OS 7 · ABC1234'));
    await tester.pumpAndSettle();
    await tocarBotao<FilledButton>(tester, 'Montar orçamento');
    return os;
  }

  Future<void> adicionar(WidgetTester tester, String tipo, String nome) async {
    await tocarBotao<OutlinedButton>(tester, 'Adicionar $tipo');
    await tester.tap(find.text(nome));
    await tester.pumpAndSettle();
  }

  Future<void> confirmarOrcamento(WidgetTester tester) async {
    final botao = find.widgetWithText(FilledButton, 'Confirmar orçamento');
    await tester.ensureVisible(botao);
    await tester.tap(botao);
    await tester.pumpAndSettle();
  }

  testWidgets('009 CA01 e CA02: soma, desconta e confirma', (tester) async {
    final os = await abrirOrcamento(tester);
    await adicionar(tester, 'serviço', 'Revisão');
    await adicionar(tester, 'peça', 'Pastilha');
    await tester.enterText(campoDeTexto('Desconto'), '1000');
    await tester.pumpAndSettle();

    expect(find.text('Subtotal: R\$ 125,90'), findsOneWidget);
    expect(find.text('Total: R\$ 115,90'), findsOneWidget);
    expect(find.textContaining('exige autorização'), findsNothing);
    await confirmarOrcamento(tester);
    expect(os.orcamentos.single.itens, hasLength(2));
    expect(os.confirmados, ['o1']);
  });

  testWidgets('009 CA03: sem itens não envia', (tester) async {
    final os = await abrirOrcamento(tester);
    await confirmarOrcamento(tester);
    expect(find.text('Inclua ao menos um serviço ou peça.'), findsOneWidget);
    expect(os.orcamentos, isEmpty);
  });

  testWidgets('009 CA05 e CA06: avisa saldo e desconto alto', (tester) async {
    await abrirOrcamento(tester, saldo: 0);
    await adicionar(tester, 'peça', 'Pastilha');
    await tester.enterText(campoDeTexto('Desconto'), '1000');
    await tester.pumpAndSettle();

    expect(find.textContaining('Saldo insuficiente'), findsOneWidget);
    expect(find.textContaining('exige autorização'), findsOneWidget);
  });

  testWidgets('008 CA05: envia os itens indicados', (tester) async {
    final os = await abrirDiagnostico(tester);
    await tester.enterText(campoDeTexto('Diagnóstico'), 'Freios');
    await adicionar(tester, 'peça', 'Pastilha');
    await tocarBotao<FilledButton>(tester, 'Registrar diagnóstico');
    expect(os.itensDiagnosticados.single.single.id, 'p1');
  });

  testWidgets('008 CA05: leva os itens do diagnóstico ao orçamento', (
    tester,
  ) async {
    await abrirOrcamento(
      tester,
      indicados: const [
        ItemDoOrcamento(
          tipo: TipoDeItem.peca,
          id: 'p1',
          descricao: 'Pastilha',
          quantidade: 2,
          valorUnitarioCentavos: 5000,
        ),
      ],
    );
    await tocarBotao<OutlinedButton>(tester, 'Usar itens do diagnóstico');
    expect(find.text('Subtotal: R\$ 100,00'), findsOneWidget);
  });

  Future<OsFalso> abrirAguardando(WidgetTester tester) async {
    final os = OsFalso([
      ordem('o1', status: StatusOrdemServico.aguardandoAprovacao),
    ]);
    await abrirApp(
      tester,
      autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioAtendente),
      overrides: [osRepositoryProvider.overrideWithValue(os)],
    );
    await tester.tap(find.widgetWithText(CartaoDeLista, 'OS'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('OS 7 · ABC1234'));
    await tester.pumpAndSettle();
    return os;
  }

  testWidgets('011 CA01: registra a aprovação por telefone', (tester) async {
    final os = await abrirAguardando(tester);
    await tocarBotao<FilledButton>(tester, 'Registrar resposta do cliente');
    await tester.tap(find.text('Telefone'));
    await tocarBotao<FilledButton>(tester, 'Cliente aprovou');
    expect(os.respostas.single.aprovada, isTrue);
    expect(os.respostas.single.contato, FormaDeContato.telefone);
    expect(os.respostas.single.totalCentavos, 0);
  });

  testWidgets('011 CA02: recusa exige motivo e confirmação', (tester) async {
    final os = await abrirAguardando(tester);
    await tocarBotao<FilledButton>(tester, 'Registrar resposta do cliente');
    await tocarBotao<OutlinedButton>(tester, 'Cliente recusou');
    expect(find.text('Informe o motivo da recusa.'), findsOneWidget);

    await tester.enterText(campoDeTexto('Motivo (só na recusa)'), 'Caro');
    await tocarBotao<OutlinedButton>(tester, 'Cliente recusou');
    await tocarBotao<FilledButton>(tester, 'Registrar recusa');
    expect(os.respostas.single.motivo, 'Caro');
  });

  testWidgets('011 CA05: reabre o orçamento', (tester) async {
    final os = await abrirAguardando(tester);
    await tocarBotao<OutlinedButton>(tester, 'Revisar orçamento');
    expect(os.revisados, ['o1']);
  });

  Future<OsFalso> abrirOsEm(
    WidgetTester tester,
    UsuarioSessao usuario,
    OrdemServico alvo,
  ) async {
    final os = OsFalso([alvo]);
    await abrirApp(
      tester,
      autenticacao: AutenticacaoFalsa(sessaoInicial: usuario),
      overrides: [
        osRepositoryProvider.overrideWithValue(os),
        pecasRepositoryProvider.overrideWithValue(
          PecasFalso([peca('p1', descricao: 'Pastilha')]),
        ),
      ],
    );
    await tester.tap(find.widgetWithText(CartaoDeLista, 'OS'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('OS 7 · ABC1234'));
    await tester.pumpAndSettle();
    return os;
  }

  testWidgets('012 CA01: inicia o serviço aprovado', (tester) async {
    final os = await abrirOsEm(
      tester,
      usuarioMecanico,
      ordem('o1', status: StatusOrdemServico.aprovada),
    );
    await tocarBotao<FilledButton>(tester, 'Abrir execução');
    await tocarBotao<FilledButton>(tester, 'Iniciar serviço');
    expect(os.iniciadas, ['o1']);
  });

  testWidgets('012 CA03 e CA05: anota e pede complemento', (tester) async {
    final os = await abrirOsEm(
      tester,
      usuarioMecanico,
      ordem('o1', status: StatusOrdemServico.emExecucao),
    );
    await tocarBotao<FilledButton>(tester, 'Abrir execução');
    await tester.enterText(
      campoDeTexto('Observação do andamento'),
      'Desmontado',
    );
    await tocarBotao<OutlinedButton>(tester, 'Anotar');
    expect(os.anotacoes, ['Desmontado']);

    await tester.enterText(campoDeTexto('O que foi encontrado'), 'Disco');
    await adicionar(tester, 'peça', 'Pastilha');
    await tocarBotao<OutlinedButton>(tester, 'Pedir orçamento complementar');
    expect(os.complementosPedidos.single.$1, 'Disco');
  });

  testWidgets('012 CA06: o atendente revisa e registra a resposta', (
    tester,
  ) async {
    final os = await abrirOsEm(
      tester,
      usuarioAtendente,
      ordem(
        'o1',
        status: StatusOrdemServico.emExecucao,
        complementos: const [
          Complemento(
            id: 'c1',
            numero: 1,
            situacao: SituacaoDoComplemento.pedido,
            pedido: 'Disco empenado',
            orcamento: Orcamento(
              itens: [
                ItemDoOrcamento(
                  tipo: TipoDeItem.peca,
                  id: 'p1',
                  descricao: 'Pastilha',
                  quantidade: 1,
                  valorUnitarioCentavos: 5000,
                ),
              ],
            ),
          ),
        ],
      ),
    );
    await tocarBotao<FilledButton>(tester, 'Revisar complemento');
    expect(find.text('Pedido do mecânico: Disco empenado'), findsOneWidget);
    await tocarBotao<FilledButton>(tester, 'Salvar e registrar resposta');
    expect(os.complementosRevisados.single.totalCentavos, 5000);
    await tocarBotao<FilledButton>(tester, 'Cliente aprovou');
    expect(os.complementosRespondidos.single.$1, 'c1');
    expect(os.complementosRespondidos.single.$2.totalCentavos, 5000);
  });

  testWidgets('ação recusada recarrega a OS e tira o botão velho', (
    tester,
  ) async {
    final os = await abrirOsEm(
      tester,
      usuarioMecanico,
      ordem('o1', status: StatusOrdemServico.aprovada),
    );
    await tocarBotao<FilledButton>(tester, 'Abrir execução');
    os.ordens[0] = ordem('o1', status: StatusOrdemServico.emExecucao);
    os.falharNaProxima = const ApiException(
      status: 409,
      codigo: 'estado_invalido',
      mensagem: 'x',
    );
    await tocarBotao<FilledButton>(tester, 'Iniciar serviço');

    expect(find.text('Iniciar serviço'), findsNothing);
  });

  testWidgets('013 CA01 e CA04: lança a peça aprovada e remove', (
    tester,
  ) async {
    final os = await abrirOsEm(
      tester,
      usuarioMecanico,
      ordem(
        'o1',
        status: StatusOrdemServico.emExecucao,
        pecasAprovadas: const [
          PecaAprovada(
            pecaId: 'p1',
            descricao: 'Pastilha',
            aprovada: 2,
            lancada: 1,
          ),
        ],
        pecasUsadas: const [
          PecaUsada(
            id: 'u1',
            descricao: 'Pastilha',
            quantidade: 1,
            mecanicoNome: 'Davi',
          ),
        ],
      ),
    );
    await tocarBotao<FilledButton>(tester, 'Abrir execução');
    await tocarBotao<TextButton>(tester, 'Lançar');
    await tocarBotao<FilledButton>(tester, 'Lançar peça');
    expect(os.lancadas, [('p1', 1)]);

    await tester.ensureVisible(find.byTooltip('Remover Pastilha'));
    await tester.tap(find.byTooltip('Remover Pastilha'));
    await tester.pumpAndSettle();
    expect(os.estornadas, ['u1']);
  });

  testWidgets('014 CA05: avisa a peça sem lançamento e conclui', (
    tester,
  ) async {
    final os = await abrirOsEm(
      tester,
      usuarioMecanico,
      ordem(
        'o1',
        status: StatusOrdemServico.emExecucao,
        pecasAprovadas: const [
          PecaAprovada(
            pecaId: 'p1',
            descricao: 'Pastilha',
            aprovada: 2,
            lancada: 0,
          ),
        ],
      ),
    );
    await tocarBotao<FilledButton>(tester, 'Abrir execução');
    await tocarBotao<FilledButton>(tester, 'Concluir serviço');
    expect(find.textContaining('2 × Pastilha'), findsOneWidget);
    await tocarBotao<FilledButton>(tester, 'Concluir');
    expect(os.concluidas, ['o1']);
    // Concluída, a OS sai da fila do mecânico: o detalhe dela responderia "não encontrada".
    expect(find.text('Ordens de serviço'), findsOneWidget);
  });

  testWidgets('015 CA06: divide em duas formas até fechar o total', (
    tester,
  ) async {
    final os = await abrirOsEm(
      tester,
      usuarioAtendente,
      ordem(
        'o1',
        status: StatusOrdemServico.concluida,
        totalAPagarCentavos: 10000,
      ),
    );
    await tocarBotao<FilledButton>(tester, 'Pagamento e entrega');
    await tester.enterText(campoDeTexto('Valor 1'), '40,00');
    await tester.pumpAndSettle();
    expect(find.text('Falta R\$ 60,00'), findsOneWidget);
    await tocarBotao<OutlinedButton>(tester, 'Adicionar outra forma');
    await tocarBotao<FilledButton>(tester, 'Registrar entrega');
    expect(os.entregas.single.map((p) => p.valorCentavos), [4000, 6000]);
  });

  testWidgets('017 CA02 e CA05: cancela com motivo e retém a peça', (
    tester,
  ) async {
    final os = await abrirOsEm(
      tester,
      usuarioAtendente,
      ordem(
        'o1',
        status: StatusOrdemServico.emExecucao,
        pecasUsadas: const [
          PecaUsada(
            id: 'u1',
            descricao: 'Pastilha',
            quantidade: 1,
            mecanicoNome: 'Davi',
          ),
        ],
      ),
    );
    await tocarBotao<TextButton>(tester, 'Cancelar OS');
    await tocarBotao<FilledButton>(tester, 'Confirmar cancelamento');
    expect(os.cancelamentos, isEmpty);

    await tester.enterText(
      find.widgetWithText(TextFormField, 'Motivo do cancelamento'),
      'Desistiu',
    );
    await tester.tap(find.text('Não devolver 1 × Pastilha'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Por que não volta'),
      'Instalada',
    );
    await tocarBotao<FilledButton>(tester, 'Confirmar cancelamento');
    expect(os.cancelamentos.single.$1, 'Desistiu');
    expect(os.cancelamentos.single.$2, {'u1': 'Instalada'});
  });

  testWidgets('016 CA01 e CA03: busca por número e avisa quando não acha', (
    tester,
  ) async {
    final os = await abrirOsEm(tester, usuarioAtendente, ordem('o1'));
    expect(find.text('Histórico'), findsOneWidget);
    expect(find.textContaining('Ana de teste'), findsOneWidget);

    await tester.tap(find.byTooltip('Voltar para as OS'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Buscar'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.widgetWithText(TextField, 'Número da OS'),
      '999',
    );
    await tocarBotao<FilledButton>(tester, 'Aplicar filtros');

    expect(os.filtros.last.numero, 999);
    expect(find.text('Nenhuma OS encontrada.'), findsOneWidget);
  });

  testWidgets('016 CA02: a busca do mecânico não tem cliente nem período', (
    tester,
  ) async {
    await abrirOsEm(tester, usuarioMecanico, ordem('o1'));
    await tester.tap(find.byTooltip('Voltar para as OS'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Buscar'));
    await tester.pumpAndSettle();
    expect(find.widgetWithText(TextField, 'Placa'), findsOneWidget);
    expect(find.widgetWithText(TextField, 'Nome do cliente'), findsNothing);
    expect(find.text('Qualquer data de abertura'), findsNothing);
  });
}
