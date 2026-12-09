import 'package:flutter_test/flutter_test.dart';
import 'package:oficina_facil/core/perfil.dart';
import 'package:oficina_facil/core/router/acesso_por_perfil.dart';
import 'package:oficina_facil/core/shell/menu_por_perfil.dart';

void main() {
  group('menu por perfil', () {
    test(
      'o gerente tem Início, OS, Usuários, Serviços, Descontos e Faturamento',
      () {
        expect(menuDoPerfil(Perfil.gerente).map((i) => i.rotulo), [
          'Início',
          'OS',
          'Usuários',
          'Serviços',
          'Descontos',
          'Faturamento',
        ]);
      },
    );

    test('o atendente tem Início, OS e Clientes', () {
      expect(menuDoPerfil(Perfil.atendente).map((i) => i.rotulo), [
        'Início',
        'OS',
        'Clientes',
      ]);
    });

    test('o mecânico tem Início e OS', () {
      expect(menuDoPerfil(Perfil.mecanico).map((i) => i.rotulo), [
        'Início',
        'OS',
      ]);
    });

    test('o almoxarife tem Início e Peças', () {
      expect(menuDoPerfil(Perfil.almoxarife).map((i) => i.rotulo), [
        'Início',
        'Peças',
      ]);
    });

    test('nenhum perfil vê no menu uma tela que não pode abrir', () {
      // O menu e o controle de acesso precisam concordar.
      for (final perfil in Perfil.values) {
        for (final item in menuDoPerfil(perfil)) {
          expect(
            AcessoPorPerfil.permite(perfil, item.rota),
            isTrue,
            reason: '${perfil.name} vê ${item.rotulo}',
          );
        }
      }
    });
  });

  group('item selecionado', () {
    final itens = menuDoPerfil(Perfil.gerente);

    test('Início só casa com a raiz', () {
      expect(indiceSelecionado(itens, '/'), 0);
    });

    test('Usuários casa com a lista e com as subrotas', () {
      expect(indiceSelecionado(itens, '/usuarios'), 2);
      expect(indiceSelecionado(itens, '/usuarios/novo'), 2);
      expect(indiceSelecionado(itens, '/usuarios/abc'), 2);
    });

    test('Serviços casa com a lista e com as subrotas', () {
      expect(indiceSelecionado(itens, '/servicos'), 3);
      expect(indiceSelecionado(itens, '/servicos/novo'), 3);
      expect(indiceSelecionado(itens, '/servicos/abc'), 3);
    });

    test('rota fora do menu seleciona o primeiro item', () {
      expect(indiceSelecionado(itens, '/outra'), 0);
    });
  });
}
