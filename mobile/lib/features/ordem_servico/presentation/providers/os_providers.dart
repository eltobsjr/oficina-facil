import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/lista_paginada.dart';
import '../../../../core/network/api_client.dart';
import '../../data/os_repository_api.dart';
import '../../domain/entities/ordem_servico.dart';
import '../../domain/repositories/os_repository.dart';

final osRepositoryProvider = Provider<OsRepository>(
  (ref) => OsRepositoryApi(ref.watch(apiClientProvider)),
);

class OsListaNotifier extends AsyncNotifier<ListaPaginada<OrdemServico>>
    with CarregaMais<OrdemServico> {
  @override
  Future<ListaPaginada<OrdemServico>> build() => buscarPagina(1);

  @override
  Future<ListaPaginada<OrdemServico>> buscarPagina(int pagina) async {
    final resultado = await ref
        .read(osRepositoryProvider)
        .listar(pagina: pagina);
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
