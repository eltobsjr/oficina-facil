import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:oficina_facil/core/widgets/cartao_de_lista.dart';
import 'package:oficina_facil/features/avisos/domain/entities/aviso.dart';
import 'package:oficina_facil/features/descontos/presentation/providers/descontos_providers.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/orcamento.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/status_ordem_servico.dart';
import 'package:oficina_facil/features/ordem_servico/presentation/providers/os_providers.dart';

import '../../helpers/abrir_app.dart';
import '../../helpers/autenticacao_falsa.dart';
import '../../helpers/avisos_falso.dart';
import '../../helpers/campos.dart';
import '../../helpers/descontos_falso.dart';
import '../../helpers/os_falso.dart';

/// Orçamento salvo de R$ 100,00 com R$ 20,00 de desconto.
Orcamento _salvo([AutorizacaoDeDesconto? autorizacao]) => Orcamento(
  itens: const [
    ItemDoOrcamento(
      tipo: TipoDeItem.servico,
      id: 's1',
      descricao: 'Revisão',
      quantidade: 1,
      valorUnitarioCentavos: 10000,
    ),
  ],
  descontoCentavos: 2000,
  autorizacao: autorizacao,
);

OsFalso _os(Orcamento orcamento) => OsFalso([
  ordem('o1', status: StatusOrdemServico.diagnosticada, orcamento: orcamento),
]);

Future<void> _abrirOrcamento(
  WidgetTester tester,
  OsFalso os, {
  AvisosFalso? avisos,
}) async {
  await abrirApp(
    tester,
    autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioAtendente),
    avisos: avisos,
    overrides: [osRepositoryProvider.overrideWithValue(os)],
  );
  await tester.tap(find.widgetWithText(CartaoDeLista, 'OS'));
  await tester.pumpAndSettle();
  await tester.tap(find.text('OS 7 · ABC1234'));
  await tester.pumpAndSettle();
  await tocarBotao<FilledButton>(tester, 'Montar orçamento');
}

Future<void> _abrirDescontos(
  WidgetTester tester,
  DescontosFalso descontos,
) async {
  await abrirApp(
    tester,
    autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioGerente),
    overrides: [descontosRepositoryProvider.overrideWithValue(descontos)],
  );
  await tester.tap(find.widgetWithText(CartaoDeLista, 'Descontos'));
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('CA01: o atendente pede a autorização e fica aguardando', (
    tester,
  ) async {
    final os = _os(_salvo());
    await _abrirOrcamento(tester, os);
    await tocarBotao<OutlinedButton>(tester, 'Pedir autorização');

    expect(os.orcamentos.single.descontoCentavos, 2000);
    expect(os.descontosPedidos, ['o1']);
    expect(find.textContaining('Aguardando o gerente'), findsOneWidget);
    expect(find.text('Pedir autorização'), findsNothing);
  });

  testWidgets('CA01: até 10% não há o que pedir', (tester) async {
    await _abrirOrcamento(tester, _os(_salvo()));
    await tester.enterText(campoDeTexto('Desconto'), '1000');
    await tester.pumpAndSettle();

    expect(find.text('Pedir autorização'), findsNothing);
  });

  testWidgets('CA02: o gerente aprova o valor pedido', (tester) async {
    final descontos = DescontosFalso([solicitacao('d1')]);
    await _abrirDescontos(tester, descontos);
    await tester.tap(find.text('OS 7 · R\$ 20,00'));
    await tester.pumpAndSettle();
    await tocarBotao<FilledButton>(tester, 'Aprovar');

    expect(descontos.decisoes.single, ('d1', true, 2000));
    expect(find.text('Desconto aprovado.'), findsOneWidget);
  });

  testWidgets('CA02: o gerente recusa depois de confirmar', (tester) async {
    final descontos = DescontosFalso([solicitacao('d1')]);
    await _abrirDescontos(tester, descontos);
    await tester.tap(find.text('OS 7 · R\$ 20,00'));
    await tester.pumpAndSettle();
    await tocarBotao<OutlinedButton>(tester, 'Recusar');
    expect(descontos.decisoes, isEmpty);
    await tocarBotao<FilledButton>(tester, 'Recusar desconto');

    expect(descontos.decisoes.single, ('d1', false, null));
  });

  testWidgets('CA03: autoriza valor menor, nunca maior', (tester) async {
    final descontos = DescontosFalso([solicitacao('d1')]);
    await _abrirDescontos(tester, descontos);
    await tester.tap(find.text('OS 7 · R\$ 20,00'));
    await tester.pumpAndSettle();
    await tester.enterText(campoDeTexto('Desconto autorizado'), '2001');
    await tocarBotao<FilledButton>(tester, 'Aprovar');
    expect(find.text('O máximo é R\$ 20,00'), findsOneWidget);
    expect(descontos.decisoes, isEmpty);

    await tester.enterText(campoDeTexto('Desconto autorizado'), '1500');
    await tocarBotao<FilledButton>(tester, 'Aprovar');
    expect(descontos.decisoes.single, ('d1', true, 1500));
  });

  testWidgets('CA06: na recusa, o atendente ajusta e confirma', (tester) async {
    final os = _os(
      _salvo(
        const AutorizacaoDeDesconto(
          status: StatusDaAutorizacao.recusada,
          descontoSolicitadoCentavos: 2000,
        ),
      ),
    );
    await _abrirOrcamento(tester, os);
    expect(find.textContaining('recusado'), findsOneWidget);
    expect(find.text('Pedir autorização'), findsOneWidget);

    await tester.enterText(campoDeTexto('Desconto'), '0');
    await tester.pumpAndSettle();
    expect(find.text('Pedir autorização'), findsNothing);
    await tocarBotao<FilledButton>(tester, 'Confirmar orçamento');

    expect(os.orcamentos.single.descontoCentavos, 0);
    expect(os.confirmados, ['o1']);
  });

  testWidgets('CA09: a decisão chega à tela do orçamento sem recarregar', (
    tester,
  ) async {
    final os = _os(
      _salvo(
        const AutorizacaoDeDesconto(
          status: StatusDaAutorizacao.pendente,
          descontoSolicitadoCentavos: 2000,
        ),
      ),
    );
    final avisos = AvisosFalso();
    await _abrirOrcamento(tester, os, avisos: avisos);
    os.ordens[0] = ordem(
      'o1',
      status: StatusOrdemServico.diagnosticada,
      orcamento: _salvo(
        const AutorizacaoDeDesconto(
          status: StatusDaAutorizacao.aprovada,
          descontoSolicitadoCentavos: 2000,
          descontoAutorizadoCentavos: 2000,
        ),
      ),
    );
    avisos.chegar(aviso('n1', tipo: TipoDeAviso.descontoDecidido));
    await tester.pumpAndSettle();

    expect(find.textContaining('aprovado'), findsOneWidget);
  });

  testWidgets('CA09: o aviso novo chega, é marcado como lido e leva à tela', (
    tester,
  ) async {
    final avisos = AvisosFalso();
    await abrirApp(
      tester,
      autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioGerente),
      avisos: avisos,
      overrides: [
        descontosRepositoryProvider.overrideWithValue(DescontosFalso()),
      ],
    );
    await tester.tap(find.byTooltip('Avisos'));
    await tester.pumpAndSettle();
    expect(find.text('Nenhum aviso por enquanto.'), findsOneWidget);

    avisos.chegar(aviso('n1'));
    await tester.pumpAndSettle();
    expect(find.byTooltip('Avisos, 1 não lido'), findsOneWidget);
    await tester.tap(find.text('Desconto aguardando decisão'));
    await tester.pumpAndSettle();

    expect(avisos.lidos, ['n1']);
    expect(find.text('Nenhum pedido de desconto.'), findsOneWidget);
    expect(find.byTooltip('Avisos'), findsOneWidget);
  });

  testWidgets('CA09: o mecânico não tem avisos', (tester) async {
    await abrirApp(
      tester,
      autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioMecanico),
    );

    expect(find.byTooltip('Avisos'), findsNothing);
  });

  testWidgets('a barra com avisos cabe num celular estreito', (tester) async {
    await abrirApp(
      tester,
      autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioGerente),
      avisos: AvisosFalso([aviso('n1')]),
      tamanho: const Size(360, 740),
    );

    expect(tester.takeException(), isNull);
  });

  testWidgets('pedido refeito com outro valor deixa a tela aguardando', (
    tester,
  ) async {
    AutorizacaoDeDesconto pendente(int valor) => AutorizacaoDeDesconto(
      status: StatusDaAutorizacao.pendente,
      descontoSolicitadoCentavos: valor,
    );
    final os = _os(_salvo(pendente(2000)));
    await _abrirOrcamento(tester, os);
    await tester.enterText(campoDeTexto('Desconto'), '30,00');
    await tester.pumpAndSettle();
    os.ordens[0] = ordem(
      'o1',
      status: StatusOrdemServico.diagnosticada,
      orcamento: Orcamento(
        itens: _salvo(pendente(2000)).itens,
        descontoCentavos: 3000,
        autorizacao: pendente(3000),
      ),
    );
    await tocarBotao<OutlinedButton>(tester, 'Pedir autorização');

    expect(find.text('Pedir autorização'), findsNothing);
  });

  testWidgets('aviso de desconto decidido leva ao detalhe da OS', (
    tester,
  ) async {
    await abrirApp(
      tester,
      autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioAtendente),
      avisos: AvisosFalso([aviso('n1', tipo: TipoDeAviso.descontoDecidido)]),
      overrides: [
        osRepositoryProvider.overrideWithValue(
          OsFalso([ordem('o1', status: StatusOrdemServico.aprovada)]),
        ),
      ],
    );
    await tester.tap(find.byTooltip('Avisos, 1 não lido'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Desconto decidido'));
    await tester.pumpAndSettle();

    expect(find.text('Salvar sem confirmar'), findsNothing);
    expect(find.text('Confirmar orçamento'), findsNothing);
    expect(find.textContaining('ABC1234'), findsWidgets);
  });

  testWidgets('o gerente vê que o pedido é de um complemento', (tester) async {
    await abrirApp(
      tester,
      autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioGerente),
      avisos: AvisosFalso([aviso('n1')]),
      overrides: [
        descontosRepositoryProvider.overrideWithValue(
          DescontosFalso([solicitacao('s1', complementoNumero: 2)]),
        ),
      ],
    );
    await tester.tap(find.byTooltip('Avisos, 1 não lido'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Desconto aguardando decisão'));
    await tester.pumpAndSettle();

    expect(find.textContaining('Complemento 2'), findsOneWidget);
  });
}
