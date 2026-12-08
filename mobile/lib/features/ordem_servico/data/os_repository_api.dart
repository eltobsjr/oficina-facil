import '../../../core/network/api_client.dart';
import '../../../core/network/api_exception.dart';
import '../domain/entities/ordem_servico.dart';
import '../domain/entities/status_ordem_servico.dart';
import '../domain/repositories/os_repository.dart';

class OsRepositoryApi implements OsRepository {
  OsRepositoryApi(this._api);

  static const tamanhoDaPagina = 20;

  final ApiClient _api;

  static OrdemServico ordem(Object? json) {
    final mapa = json as Map<String, dynamic>;
    final cliente = mapa['cliente'] as Map<String, dynamic>;
    final veiculo = mapa['veiculo'] as Map<String, dynamic>;
    return OrdemServico(
      id: mapa['id'] as String,
      numero: mapa['numero'] as int,
      status: StatusOrdemServico.fromApi(mapa['status'] as String),
      abertaEm: DateTime.parse(mapa['abertaEm'] as String),
      clienteNome: cliente['nome'] as String,
      clienteDocumento: cliente['documento'] as String?,
      clienteTelefone: cliente['telefone'] as String?,
      placa: veiculo['placa'] as String,
      marca: veiculo['marca'] as String,
      modelo: veiculo['modelo'] as String,
      queixa: mapa['queixa'] as String?,
      quilometragemEntrada: mapa['quilometragemEntrada'] as int?,
    );
  }

  @override
  Future<PaginaDeOs> listar({required int pagina}) async {
    final corpo =
        await _api.chamar(
              'GET',
              '/os',
              query: {'pagina': pagina, 'limite': tamanhoDaPagina},
            )
            as Map<String, dynamic>;
    return PaginaDeOs(
      itens: [for (final item in corpo['itens'] as List) ordem(item)],
      total: corpo['total'] as int,
      pagina: corpo['pagina'] as int,
    );
  }

  @override
  Future<OrdemServico> detalhar(String id) async =>
      ordem(await _api.chamar('GET', '/os/$id'));

  @override
  Future<OrdemServico> abrir(DadosDaAbertura d) async {
    try {
      return ordem(
        await _api.chamar(
          'POST',
          '/os',
          corpo: {
            'clienteId': d.clienteId,
            'veiculoId': d.veiculoId,
            'queixa': d.queixa,
            'quilometragemEntrada': d.quilometragemEntrada,
          },
        ),
      );
    } on ApiException catch (erro) {
      final detalhes = erro.detalhes;
      if (erro.codigo == 'veiculo_com_os_ativa' &&
          detalhes is Map &&
          detalhes['existente'] is Map) {
        final existente = detalhes['existente'] as Map;
        throw OsAtivaException(
          id: existente['id'] as String,
          numero: existente['numero'] as int,
        );
      }
      rethrow;
    }
  }
}
