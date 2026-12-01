import '../../../core/network/api_client.dart';
import '../../../core/network/api_exception.dart';
import '../domain/entities/servico.dart';
import '../domain/repositories/servicos_repository.dart';

class ServicosRepositoryApi implements ServicosRepository {
  ServicosRepositoryApi(this._api);

  static const tamanhoDaPagina = 20;

  final ApiClient _api;

  static Servico servico(Object? json) {
    final mapa = json as Map<String, dynamic>;
    return Servico(
      id: mapa['id'] as String,
      codigo: mapa['codigo'] as String,
      descricao: mapa['descricao'] as String,
      valorCentavos: mapa['valorCentavos'] as int,
      tempoEstimadoMin: mapa['tempoEstimadoMin'] as int,
      ativo: mapa['ativo'] as bool,
    );
  }

  static Map<String, dynamic> _corpo(DadosDoServico d) => {
    'codigo': d.codigo,
    'descricao': d.descricao,
    'valorCentavos': d.valorCentavos,
    'tempoEstimadoMin': d.tempoEstimadoMin,
  };

  /// Troca o 409 de código repetido pela exceção do domínio, com o cadastro existente.
  Future<Servico> _gravar(Future<dynamic> Function() chamada) async {
    try {
      return servico(await chamada());
    } on ApiException catch (erro) {
      final detalhes = erro.detalhes;
      if (erro.codigo == 'codigo_duplicado' &&
          detalhes is Map &&
          detalhes['existente'] != null) {
        throw CodigoDeServicoDuplicadoException(servico(detalhes['existente']));
      }
      rethrow;
    }
  }

  @override
  Future<PaginaDeServicos> listar(
    String busca, {
    required int pagina,
    bool? somenteAtivos,
  }) async {
    final corpo =
        await _api.chamar(
              'GET',
              '/servicos',
              query: {
                'pagina': pagina,
                'limite': tamanhoDaPagina,
                if (busca.trim().isNotEmpty) 'q': busca.trim(),
                'ativo': ?somenteAtivos,
              },
            )
            as Map<String, dynamic>;
    return PaginaDeServicos(
      itens: [for (final item in corpo['itens'] as List) servico(item)],
      total: corpo['total'] as int,
      pagina: corpo['pagina'] as int,
    );
  }

  /// A API não tem `GET /servicos/:id`; o formulário busca o serviço pela lista.
  @override
  Future<Servico> detalhar(String id) async {
    var pagina = 1;
    while (true) {
      final resultado = await listar('', pagina: pagina);
      for (final item in resultado.itens) {
        if (item.id == id) return item;
      }
      if (pagina * tamanhoDaPagina >= resultado.total) break;
      pagina++;
    }
    throw const ApiException(
      status: 404,
      codigo: 'nao_encontrado',
      mensagem: 'Serviço não encontrado',
    );
  }

  @override
  Future<Servico> criar(DadosDoServico dados) =>
      _gravar(() => _api.chamar('POST', '/servicos', corpo: _corpo(dados)));

  @override
  Future<Servico> alterar(String id, DadosDoServico dados) => _gravar(
    () => _api.chamar('PATCH', '/servicos/$id', corpo: _corpo(dados)),
  );

  @override
  Future<Servico> inativar(String id) async =>
      servico(await _api.chamar('POST', '/servicos/$id/inativar'));
}
