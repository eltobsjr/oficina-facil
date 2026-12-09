import '../../../core/network/api_client.dart';
import '../domain/entities/aviso.dart';
import '../domain/repositories/avisos_repository.dart';

class AvisosRepositoryApi implements AvisosRepository {
  AvisosRepositoryApi(this._api, this._chegadas);

  final ApiClient _api;
  final Stream<void> Function() _chegadas;

  @override
  Future<PaginaDeAvisos> listar({required int pagina}) async {
    final corpo =
        await _api.chamar('GET', '/avisos', query: {'pagina': pagina})
            as Map<String, dynamic>;
    return PaginaDeAvisos(
      itens: [
        for (final item in corpo['itens'] as List)
          Aviso(
            id: item['id'] as String,
            tipo: TipoDeAviso.fromApi(item['tipo'] as String),
            lido: item['lido'] as bool,
            criadoEm: DateTime.parse(item['criadoEm'] as String),
            osId: item['osId'] as String?,
            osNumero: item['osNumero'] as int?,
          ),
      ],
      total: corpo['total'] as int,
      pagina: corpo['pagina'] as int,
    );
  }

  @override
  Future<void> marcarLido(String id) async {
    await _api.chamar('POST', '/avisos/$id/lido');
  }

  @override
  Stream<void> chegadas() => _chegadas();
}
