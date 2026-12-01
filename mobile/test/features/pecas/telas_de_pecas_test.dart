import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:oficina_facil/core/widgets/cartao_de_lista.dart';
import 'package:oficina_facil/features/pecas/presentation/providers/pecas_providers.dart';

import '../../helpers/abrir_app.dart';
import '../../helpers/autenticacao_falsa.dart';
import '../../helpers/campos.dart';
import '../../helpers/pecas_falso.dart';

PecasFalso _repositorio() => PecasFalso([
  peca('p1', codigo: 'PC-001', descricao: 'Filtro de óleo', saldo: 2),
  peca(
    'p2',
    codigo: 'PC-002',
    descricao: 'Pastilha de freio',
    precoCentavos: 123456,
    saldo: 20,
  ),
  peca(
    'p3',
    codigo: 'PC-003',
    descricao: 'Peça antiga',
    saldo: 0,
    ativo: false,
  ),
]);

Future<void> _abrirPecas(WidgetTester tester, PecasFalso fake) async {
  await abrirApp(
    tester,
    autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioAlmoxarife),
    overrides: [pecasRepositoryProvider.overrideWithValue(fake)],
  );
  await tester.tap(find.widgetWithText(CartaoDeLista, 'Peças'));
  await tester.pumpAndSettle();
}

Future<void> _salvar(WidgetTester tester) =>
    tocarBotao<FilledButton>(tester, 'Salvar');

void main() {
  group('T10 lista de peças', () {
    testWidgets(
      'mostra código, preço e saldo, e destaca estoque baixo (CA06)',
      (tester) async {
        await _abrirPecas(tester, _repositorio());

        expect(find.text('PC-001 · R\$ 45,90 · saldo 2'), findsOneWidget);
        expect(find.text('PC-002 · R\$ 1.234,56 · saldo 20'), findsOneWidget);
        expect(find.text('Estoque baixo'), findsWidgets);
        expect(find.text('Inativa'), findsOneWidget);
      },
    );

    testWidgets('o filtro de estoque baixo pede só as peças em alerta', (
      tester,
    ) async {
      final fake = _repositorio();
      await _abrirPecas(tester, fake);

      await tester.tap(find.widgetWithText(ChoiceChip, 'Estoque baixo'));
      await tester.pumpAndSettle();

      expect(fake.listagens.last.$2, isTrue);
      expect(find.text('Filtro de óleo'), findsOneWidget);
      expect(find.text('Pastilha de freio'), findsNothing);
    });

    testWidgets('busca sem resultado leva ao cadastro da peça (018 CA04)', (
      tester,
    ) async {
      await _abrirPecas(tester, _repositorio());

      await tester.enterText(find.byType(TextField).first, 'inexistente');
      await tester.pump(const Duration(milliseconds: 600));
      await tester.pumpAndSettle();

      expect(
        find.text('Nenhuma peça encontrada para essa busca.'),
        findsOneWidget,
      );
      await tocarBotao<OutlinedButton>(tester, 'Cadastrar peça');
      expect(find.text('Nova peça'), findsWidgets);
      expect(campoDeTexto('Código'), findsOneWidget);
    });

    testWidgets('sem peças mostra mensagem de lista vazia', (tester) async {
      await _abrirPecas(tester, PecasFalso([]));
      expect(find.text('Nenhuma peça cadastrada ainda.'), findsOneWidget);
    });
  });

  group('T11 formulário de peça', () {
    testWidgets('cadastra com preço em centavos e sem saldo (CA01)', (
      tester,
    ) async {
      final fake = _repositorio();
      await _abrirPecas(tester, fake);
      await tocarBotao<FilledButton>(tester, 'Nova peça');

      await tester.enterText(campoDeTexto('Código'), 'PC-010');
      await tester.enterText(campoDeTexto('Descrição'), 'Correia dentada');
      await tester.enterText(campoDeTexto('Preço de venda'), '25090');
      await tester.enterText(campoDeTexto('Estoque mínimo'), '3');
      await _salvar(tester);

      final dados = fake.criacoes.single;
      expect(dados.precoCentavos, 25090);
      expect(dados.estoqueMinimo, 3);
      expect(find.text('Peça cadastrada.'), findsOneWidget);
    });

    testWidgets('preço zero é recusado na tela (CA03)', (tester) async {
      final fake = _repositorio();
      await _abrirPecas(tester, fake);
      await tocarBotao<FilledButton>(tester, 'Nova peça');

      await tester.enterText(campoDeTexto('Código'), 'PC-010');
      await tester.enterText(campoDeTexto('Descrição'), 'Correia dentada');
      await tester.enterText(campoDeTexto('Preço de venda'), '0');
      await tester.enterText(campoDeTexto('Estoque mínimo'), '3');
      await _salvar(tester);

      expect(find.text('O valor precisa ser maior que zero'), findsOneWidget);
      expect(fake.criacoes, isEmpty);
    });

    testWidgets('código repetido aparece no campo (CA02)', (tester) async {
      final fake = _repositorio();
      await _abrirPecas(tester, fake);
      await tocarBotao<FilledButton>(tester, 'Nova peça');

      await tester.enterText(campoDeTexto('Código'), 'PC-001');
      await tester.enterText(campoDeTexto('Descrição'), 'Outro filtro');
      await tester.enterText(campoDeTexto('Preço de venda'), '1000');
      await tester.enterText(campoDeTexto('Estoque mínimo'), '1');
      await _salvar(tester);

      expect(
        find.text('Este código já está em uso por Filtro de óleo.'),
        findsOneWidget,
      );
    });

    testWidgets('editar mostra o saldo, que não tem campo (CA05)', (
      tester,
    ) async {
      final fake = _repositorio();
      await _abrirPecas(tester, fake);
      await tester.tap(find.text('Filtro de óleo'));
      await tester.pumpAndSettle();

      expect(find.text('Saldo em estoque: 2'), findsOneWidget);
      expect(campoDeTexto('Saldo'), findsNothing);

      await tester.enterText(campoDeTexto('Preço de venda'), '5000');
      await _salvar(tester);
      expect(fake.alteracoes.single.$2.precoCentavos, 5000);
      expect(fake.pecas.first.saldo, 2);
    });

    testWidgets('inativa depois de confirmar', (tester) async {
      final fake = _repositorio();
      await _abrirPecas(tester, fake);
      await tester.tap(find.text('Filtro de óleo'));
      await tester.pumpAndSettle();

      await tocarBotao<OutlinedButton>(tester, 'Inativar peça');
      await tocarBotao<FilledButton>(tester, 'Inativar');

      expect(fake.inativados, ['p1']);
      expect(find.text('Peça inativada.'), findsOneWidget);
    });
  });

  group('T12 entrada no estoque', () {
    Future<void> abrirEntrada(WidgetTester tester, PecasFalso fake) async {
      await _abrirPecas(tester, fake);
      await tester.tap(find.text('Filtro de óleo'));
      await tester.pumpAndSettle();
      await tocarBotao<OutlinedButton>(tester, 'Dar entrada no estoque');
    }

    testWidgets('registra a entrada, atualiza o saldo e mostra o razão', (
      tester,
    ) async {
      final fake = _repositorio();
      await abrirEntrada(tester, fake);

      expect(find.text('Código PC-001 · saldo atual 2'), findsOneWidget);
      expect(find.text('Nenhuma movimentação ainda.'), findsOneWidget);

      await tester.enterText(campoDeTexto('Quantidade'), '10');
      await tester.enterText(campoDeTexto('Custo unitário'), '2500');
      await tester.enterText(campoDeTexto('Nota de origem'), 'NF 123');
      await tocarBotao<FilledButton>(tester, 'Registrar entrada');

      final entrada = fake.entradas.single.$2;
      expect(entrada.quantidade, 10);
      expect(entrada.custoUnitarioCentavos, 2500);
      expect(entrada.documentoOrigem, 'NF 123');
      expect(find.text('Entrada registrada.'), findsOneWidget);
      expect(find.text('Código PC-001 · saldo atual 12'), findsOneWidget);
      expect(find.text('Entrada +10'), findsOneWidget);
    });

    testWidgets('quantidade zero é recusada e nada é enviado (CA03)', (
      tester,
    ) async {
      final fake = _repositorio();
      await abrirEntrada(tester, fake);

      await tester.enterText(campoDeTexto('Quantidade'), '0');
      await tester.enterText(campoDeTexto('Custo unitário'), '2500');
      await tester.enterText(campoDeTexto('Nota de origem'), 'NF 123');
      await tocarBotao<FilledButton>(tester, 'Registrar entrada');

      expect(
        find.text('Informe uma quantidade maior que zero'),
        findsOneWidget,
      );
      expect(fake.entradas, isEmpty);
    });

    testWidgets('sem nota de origem não registra', (tester) async {
      final fake = _repositorio();
      await abrirEntrada(tester, fake);

      await tester.enterText(campoDeTexto('Quantidade'), '5');
      await tester.enterText(campoDeTexto('Custo unitário'), '100');
      await tocarBotao<FilledButton>(tester, 'Registrar entrada');

      expect(
        find.text('Informe a nota ou documento de origem'),
        findsOneWidget,
      );
      expect(fake.entradas, isEmpty);
    });
  });
}
