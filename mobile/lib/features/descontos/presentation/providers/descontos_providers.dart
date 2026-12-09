import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/lista_paginada.dart';
import '../../../../core/network/api_client.dart';
import '../../data/descontos_repository_api.dart';
import '../../domain/entities/solicitacao_de_desconto.dart';
import '../../domain/repositories/descontos_repository.dart';

final descontosRepositoryProvider = Provider<DescontosRepository>(
  (ref) => DescontosRepositoryApi(ref.watch(apiClientProvider)),
);

class DescontosListaNotifier
    extends AsyncNotifier<ListaPaginada<SolicitacaoDeDesconto>>
    with CarregaMais<SolicitacaoDeDesconto> {
  @override
  Future<ListaPaginada<SolicitacaoDeDesconto>> build() => buscarPagina(1);

  @override
  Future<ListaPaginada<SolicitacaoDeDesconto>> buscarPagina(int pagina) async {
    final resultado = await ref
        .read(descontosRepositoryProvider)
        .listar(pagina: pagina);
    return ListaPaginada(
      itens: resultado.itens,
      total: resultado.total,
      pagina: resultado.pagina,
    );
  }
}

final descontosListaProvider =
    AsyncNotifierProvider.autoDispose<
      DescontosListaNotifier,
      ListaPaginada<SolicitacaoDeDesconto>
    >(DescontosListaNotifier.new, retry: (_, _) => null);
