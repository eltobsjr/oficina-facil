import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/lista_paginada.dart';
import '../../../../core/network/api_client.dart';
import '../../data/pecas_repository_api.dart';
import '../../domain/entities/movimentacao.dart';
import '../../domain/entities/peca.dart';
import '../../domain/repositories/pecas_repository.dart';

final pecasRepositoryProvider = Provider<PecasRepository>(
  (ref) => PecasRepositoryApi(ref.watch(apiClientProvider)),
);

/// Texto da busca da lista de peças (código ou descrição).
class BuscaPecasNotifier extends Notifier<String> {
  @override
  String build() => '';

  void definir(String texto) => state = texto;
}

final buscaPecasProvider = NotifierProvider<BuscaPecasNotifier, String>(
  BuscaPecasNotifier.new,
);

/// Filtro "só abaixo do estoque mínimo" (alerta de estoque baixo, US21).
class SomenteAbaixoDoMinimoNotifier extends Notifier<bool> {
  @override
  bool build() => false;

  void definir(bool valor) => state = valor;
}

final somenteAbaixoDoMinimoProvider =
    NotifierProvider<SomenteAbaixoDoMinimoNotifier, bool>(
      SomenteAbaixoDoMinimoNotifier.new,
    );

class PecasListaNotifier extends AsyncNotifier<ListaPaginada<Peca>>
    with CarregaMais<Peca> {
  @override
  Future<ListaPaginada<Peca>> build() {
    ref.watch(buscaPecasProvider);
    ref.watch(somenteAbaixoDoMinimoProvider);
    return buscarPagina(1);
  }

  @override
  Future<ListaPaginada<Peca>> buscarPagina(int pagina) async {
    final resultado = await ref
        .read(pecasRepositoryProvider)
        .listar(
          ref.read(buscaPecasProvider),
          pagina: pagina,
          somenteAbaixoDoMinimo: ref.read(somenteAbaixoDoMinimoProvider),
        );
    return ListaPaginada(
      itens: resultado.itens,
      total: resultado.total,
      pagina: resultado.pagina,
    );
  }
}

final pecasListaProvider =
    AsyncNotifierProvider<PecasListaNotifier, ListaPaginada<Peca>>(
      PecasListaNotifier.new,
      // Sem repetição automática: o erro aparece na tela com "Tentar de novo".
      retry: (_, _) => null,
    );

final pecaDetalheProvider = FutureProvider.autoDispose.family<Peca, String>(
  (ref, id) => ref.read(pecasRepositoryProvider).detalhar(id),
  retry: (_, _) => null,
);

/// Últimas movimentações da peça (primeira página do razão).
final movimentacoesDaPecaProvider = FutureProvider.autoDispose
    .family<PaginaDeMovimentacoes, String>(
      (ref, id) =>
          ref.read(pecasRepositoryProvider).movimentacoes(id, pagina: 1),
      retry: (_, _) => null,
    );
