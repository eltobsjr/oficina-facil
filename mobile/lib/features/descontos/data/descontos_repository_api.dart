import '../../../core/network/api_client.dart';
import '../../ordem_servico/domain/entities/orcamento.dart';
import '../domain/entities/solicitacao_de_desconto.dart';
import '../domain/repositories/descontos_repository.dart';

class DescontosRepositoryApi implements DescontosRepository {
  DescontosRepositoryApi(this._api);

  final ApiClient _api;

  static SolicitacaoDeDesconto _solicitacao(Map<String, dynamic> mapa) =>
      SolicitacaoDeDesconto(
        id: mapa['id'] as String,
        osId: mapa['osId'] as String,
        osNumero: mapa['osNumero'] as int,
        complementoNumero: mapa['complementoNumero'] as int,
        atendenteNome: mapa['atendenteNome'] as String,
        status: StatusDaAutorizacao.fromApi(mapa['status'] as String),
        subtotalCentavos: mapa['subtotalCentavos'] as int,
        descontoSolicitadoCentavos: mapa['descontoSolicitadoCentavos'] as int,
        descontoAutorizadoCentavos: mapa['descontoAutorizadoCentavos'] as int?,
        decidivel: mapa['decidivel'] as bool,
        criadoEm: DateTime.parse(mapa['criadoEm'] as String),
      );

  @override
  Future<PaginaDeSolicitacoes> listar({required int pagina}) async {
    final corpo =
        await _api.chamar(
              'GET',
              '/solicitacoes-desconto',
              query: {'pagina': pagina},
            )
            as Map<String, dynamic>;
    return PaginaDeSolicitacoes(
      itens: [
        for (final item in corpo['itens'] as List)
          _solicitacao(item as Map<String, dynamic>),
      ],
      total: corpo['total'] as int,
      pagina: corpo['pagina'] as int,
    );
  }

  @override
  Future<void> decidir(
    String id, {
    required bool aprovar,
    int? descontoAutorizadoCentavos,
  }) async {
    await _api.chamar(
      'POST',
      '/solicitacoes-desconto/$id/decisao',
      corpo: {
        'aprovar': aprovar,
        'descontoAutorizadoCentavos': ?descontoAutorizadoCentavos,
      },
    );
  }
}
