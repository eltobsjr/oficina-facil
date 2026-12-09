import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/lista_paginada.dart';
import '../../../../core/network/api_client.dart';
import '../../data/os_repository_api.dart';
import '../../domain/entities/consulta.dart';
import '../../domain/entities/ordem_servico.dart';
import '../../domain/repositories/os_repository.dart';

final osRepositoryProvider = Provider<OsRepository>(
  (ref) => OsRepositoryApi(ref.watch(apiClientProvider)),
);

class FiltroDeOsNotifier extends Notifier<FiltroDeOs> {
  @override
  FiltroDeOs build() => const FiltroDeOs();

  void aplicar(FiltroDeOs filtro) => state = filtro;
}

final filtroDeOsProvider =
    NotifierProvider.autoDispose<FiltroDeOsNotifier, FiltroDeOs>(
      FiltroDeOsNotifier.new,
    );

final osHistoricoProvider = FutureProvider.autoDispose
    .family<List<Transicao>, String>(
      (ref, id) => ref.read(osRepositoryProvider).historico(id),
      retry: (_, _) => null,
    );

class OsListaNotifier extends AsyncNotifier<ListaPaginada<OrdemServico>>
    with CarregaMais<OrdemServico> {
  @override
  Future<ListaPaginada<OrdemServico>> build() {
    ref.watch(filtroDeOsProvider);
    return buscarPagina(1);
  }

  @override
  Future<ListaPaginada<OrdemServico>> buscarPagina(int pagina) async {
    final resultado = await ref
        .read(osRepositoryProvider)
        .listar(pagina: pagina, filtro: ref.read(filtroDeOsProvider));
    return ListaPaginada(
      itens: resultado.itens,
      total: resultado.total,
      pagina: resultado.pagina,
    );
  }
}

final osListaProvider =
    AsyncNotifierProvider.autoDispose<
      OsListaNotifier,
      ListaPaginada<OrdemServico>
    >(OsListaNotifier.new, retry: (_, _) => null);

final osDetalheProvider = FutureProvider.autoDispose
    .family<OrdemServico, String>(
      (ref, id) => ref.read(osRepositoryProvider).detalhar(id),
      retry: (_, _) => null,
    );
