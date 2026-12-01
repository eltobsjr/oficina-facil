import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/lista_paginada.dart';
import '../../../../core/network/api_client.dart';
import '../../data/servicos_repository_api.dart';
import '../../domain/entities/servico.dart';
import '../../domain/repositories/servicos_repository.dart';

final servicosRepositoryProvider = Provider<ServicosRepository>(
  (ref) => ServicosRepositoryApi(ref.watch(apiClientProvider)),
);

/// Texto da busca da lista de serviços (código ou descrição).
class BuscaServicosNotifier extends Notifier<String> {
  @override
  String build() => '';

  void definir(String texto) => state = texto;
}

final buscaServicosProvider = NotifierProvider<BuscaServicosNotifier, String>(
  BuscaServicosNotifier.new,
);

class ServicosListaNotifier extends AsyncNotifier<ListaPaginada<Servico>>
    with CarregaMais<Servico> {
  @override
  Future<ListaPaginada<Servico>> build() {
    ref.watch(buscaServicosProvider);
    return buscarPagina(1);
  }

  @override
  Future<ListaPaginada<Servico>> buscarPagina(int pagina) async {
    final resultado = await ref
        .read(servicosRepositoryProvider)
        .listar(ref.read(buscaServicosProvider), pagina: pagina);
    return ListaPaginada(
      itens: resultado.itens,
      total: resultado.total,
      pagina: resultado.pagina,
    );
  }
}

final servicosListaProvider =
    AsyncNotifierProvider<ServicosListaNotifier, ListaPaginada<Servico>>(
      ServicosListaNotifier.new,
      // Sem repetição automática: o erro aparece na tela com "Tentar de novo".
      retry: (_, _) => null,
    );

final servicoDetalheProvider = FutureProvider.autoDispose
    .family<Servico, String>(
      (ref, id) => ref.read(servicosRepositoryProvider).detalhar(id),
      retry: (_, _) => null,
    );
