import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:oficina_facil/core/widgets/cartao_de_lista.dart';
import 'package:oficina_facil/features/servicos/presentation/providers/servicos_providers.dart';

import '../../helpers/abrir_app.dart';
import '../../helpers/autenticacao_falsa.dart';
import '../../helpers/campos.dart';
import '../../helpers/servicos_falso.dart';

ServicosFalso _repositorio() => ServicosFalso([
  servico('s1', codigo: 'SRV-001', descricao: 'Troca de óleo'),
  servico(
    's2',
    codigo: 'SRV-002',
    descricao: 'Alinhamento',
    valorCentavos: 123456,
    tempoEstimadoMin: 90,
  ),
  servico('s3', codigo: 'SRV-003', descricao: 'Revisão antiga', ativo: false),
]);

Future<void> _abrirServicos(WidgetTester tester, ServicosFalso fake) async {
  await abrirApp(
    tester,
    autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioGerente),
    overrides: [servicosRepositoryProvider.overrideWithValue(fake)],
  );
  await tester.tap(find.widgetWithText(CartaoDeLista, 'Serviços'));
  await tester.pumpAndSettle();
}

Future<void> _salvar(WidgetTester tester) =>
    tocarBotao<FilledButton>(tester, 'Salvar');

void main() {
  group('T08 lista de serviços', () {
    testWidgets('mostra código, valor em reais e tempo, e quem está inativo', (
      tester,
    ) async {
      await _abrirServicos(tester, _repositorio());

      expect(find.text('Troca de óleo'), findsOneWidget);
      expect(find.text('SRV-001 · R\$ 80,00 · 30 min'), findsOneWidget);
      expect(find.text('SRV-002 · R\$ 1.234,56 · 90 min'), findsOneWidget);
      expect(find.text('Inativo'), findsOneWidget);
    });

    testWidgets('sem serviços mostra mensagem de lista vazia', (tester) async {
      await _abrirServicos(tester, ServicosFalso([]));
      expect(find.text('Nenhum serviço cadastrado ainda.'), findsOneWidget);
    });
  });

  group('T09 formulário de serviço', () {
    testWidgets('cadastra com o valor em centavos inteiros (CA01)', (
      tester,
    ) async {
      final fake = _repositorio();
      await _abrirServicos(tester, fake);
      await tocarBotao<FilledButton>(tester, 'Novo serviço');

      await tester.enterText(campoDeTexto('Código'), 'SRV-010');
      await tester.enterText(campoDeTexto('Descrição'), 'Balanceamento');
      await tester.enterText(campoDeTexto('Valor da mão de obra'), '15050');
      await tester.enterText(campoDeTexto('Tempo estimado (minutos)'), '45');
      await _salvar(tester);

      final dados = fake.criacoes.single;
      expect(dados.codigo, 'SRV-010');
      expect(dados.valorCentavos, 15050);
      expect(dados.tempoEstimadoMin, 45);
      expect(find.text('Serviço cadastrado.'), findsOneWidget);
    });

    testWidgets('valor zero é recusado na tela e nada é enviado (CA02)', (
      tester,
    ) async {
      final fake = _repositorio();
      await _abrirServicos(tester, fake);
      await tocarBotao<FilledButton>(tester, 'Novo serviço');

      await tester.enterText(campoDeTexto('Código'), 'SRV-010');
      await tester.enterText(campoDeTexto('Descrição'), 'Balanceamento');
      await tester.enterText(campoDeTexto('Valor da mão de obra'), '0');
      await tester.enterText(campoDeTexto('Tempo estimado (minutos)'), '45');
      await _salvar(tester);

      expect(find.text('O valor precisa ser maior que zero'), findsOneWidget);
      expect(fake.criacoes, isEmpty);
    });

    testWidgets('código repetido aparece no campo, sem fechar a tela', (
      tester,
    ) async {
      final fake = _repositorio();
      await _abrirServicos(tester, fake);
      await tocarBotao<FilledButton>(tester, 'Novo serviço');

      await tester.enterText(campoDeTexto('Código'), 'SRV-001');
      await tester.enterText(campoDeTexto('Descrição'), 'Outro óleo');
      await tester.enterText(campoDeTexto('Valor da mão de obra'), '5000');
      await tester.enterText(campoDeTexto('Tempo estimado (minutos)'), '20');
      await _salvar(tester);

      expect(
        find.text('Este código já está em uso por Troca de óleo.'),
        findsOneWidget,
      );
      expect(find.text('Novo serviço'), findsWidgets);
    });

    testWidgets('edita o preço e mostra o valor atual no campo (CA03)', (
      tester,
    ) async {
      final fake = _repositorio();
      await _abrirServicos(tester, fake);
      await tester.tap(find.text('Troca de óleo'));
      await tester.pumpAndSettle();

      expect(campoComValor('80,00'), findsOneWidget);
      await tester.enterText(campoDeTexto('Valor da mão de obra'), '9500');
      await _salvar(tester);

      expect(fake.alteracoes.single.$2.valorCentavos, 9500);
      expect(find.text('Serviço atualizado.'), findsOneWidget);
    });

    testWidgets('inativa depois de confirmar (CA04)', (tester) async {
      final fake = _repositorio();
      await _abrirServicos(tester, fake);
      await tester.tap(find.text('Troca de óleo'));
      await tester.pumpAndSettle();

      await tocarBotao<OutlinedButton>(tester, 'Inativar serviço');
      await tocarBotao<FilledButton>(tester, 'Inativar');

      expect(fake.inativados, ['s1']);
      expect(find.text('Serviço inativado.'), findsOneWidget);
    });
  });
}
