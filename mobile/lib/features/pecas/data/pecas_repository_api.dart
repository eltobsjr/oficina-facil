import '../../../core/network/api_client.dart';
import '../../../core/network/api_exception.dart';
import '../domain/entities/movimentacao.dart';
import '../domain/entities/peca.dart';
import '../domain/repositories/pecas_repository.dart';

class PecasRepositoryApi implements PecasRepository {
  PecasRepositoryApi(this._api);

  static const tamanhoDaPagina = 20;

  final ApiClient _api;

  static Peca peca(Object? json) {
    final mapa = json as Map<String, dynamic>;
    return Peca(
      id: mapa['id'] as String,
      codigo: mapa['codigo'] as String,
      descricao: mapa['descricao'] as String,
      precoCentavos: mapa['precoCentavos'] as int,
      saldo: mapa['saldo'] as int,
      estoqueMinimo: mapa['estoqueMinimo'] as int,
      abaixoDoMinimo: mapa['abaixoDoMinimo'] as bool,
      ativo: mapa['ativo'] as bool,
    );
  }

  static TipoDeMovimentacao _tipo(String valor) => switch (valor) {
    'ENTRADA' => TipoDeMovimentacao.entrada,
    'BAIXA' => TipoDeMovimentacao.baixa,
    'ESTORNO' => TipoDeMovimentacao.estorno,
    _ => throw FormatException('Tipo de movimentação desconhecido: $valor'),
  };

  static Movimentacao movimentacao(Object? json) {
    final mapa = json as Map<String, dynamic>;
    return Movimentacao(
      id: mapa['id'] as String,
      tipo: _tipo(mapa['tipo'] as String),
      quantidade: mapa['quantidade'] as int,
      custoUnitarioCentavos: mapa['custoUnitarioCentavos'] as int?,
      documentoOrigem: mapa['documentoOrigem'] as String?,
      criadoEm: DateTime.parse(mapa['criadoEm'] as String),
    );
  }

  static Map<String, dynamic> _corpo(DadosDaPeca d) => {
    'codigo': d.codigo,
    'descricao': d.descricao,
    'precoCentavos': d.precoCentavos,
    'estoqueMinimo': d.estoqueMinimo,
  };

  /// Troca o 409 de código repetido pela exceção do domínio, com o cadastro existente.
  Future<Peca> _gravar(Future<dynamic> Function() chamada) async {
    try {
      return peca(await chamada());
    } on ApiException catch (erro) {
      final detalhes = erro.detalhes;
      if (erro.codigo == 'codigo_duplicado' &&
          detalhes is Map &&
          detalhes['existente'] != null) {
        throw CodigoDePecaDuplicadoException(peca(detalhes['existente']));
      }
      rethrow;
    }
  }

  @override
  Future<PaginaDePecas> listar(
    String busca, {
    required int pagina,
    bool somenteAbaixoDoMinimo = false,
  }) async {
    final corpo =
        await _api.chamar(
              'GET',
              '/pecas',
              query: {
                'pagina': pagina,
                'limite': tamanhoDaPagina,
                if (busca.trim().isNotEmpty) 'q': busca.trim(),
                if (somenteAbaixoDoMinimo) 'abaixoDoMinimo': true,
              },
            )
            as Map<String, dynamic>;
    return PaginaDePecas(
      itens: [for (final item in corpo['itens'] as List) peca(item)],
      total: corpo['total'] as int,
      pagina: corpo['pagina'] as int,
    );
  }

  @override
  Future<Peca> detalhar(String id) async =>
      peca(await _api.chamar('GET', '/pecas/$id'));

  @override
  Future<Peca> criar(DadosDaPeca dados) =>
      _gravar(() => _api.chamar('POST', '/pecas', corpo: _corpo(dados)));

  @override
  Future<Peca> alterar(String id, DadosDaPeca dados) =>
      _gravar(() => _api.chamar('PATCH', '/pecas/$id', corpo: _corpo(dados)));

  @override
  Future<Peca> inativar(String id) async =>
      peca(await _api.chamar('POST', '/pecas/$id/inativar'));

  @override
  Future<EntradaRegistrada> registrarEntrada(
    String id,
    DadosDaEntrada dados,
  ) async {
    final corpo =
        await _api.chamar(
              'POST',
              '/pecas/$id/entradas',
              corpo: {
                'quantidade': dados.quantidade,
                'custoUnitarioCentavos': dados.custoUnitarioCentavos,
                'documentoOrigem': dados.documentoOrigem,
              },
            )
            as Map<String, dynamic>;
    return EntradaRegistrada(
      peca: peca(corpo['peca']),
      movimentacao: movimentacao(corpo['movimentacao']),
    );
  }

  @override
  Future<PaginaDeMovimentacoes> movimentacoes(
    String id, {
    required int pagina,
  }) async {
    final corpo =
        await _api.chamar(
              'GET',
              '/pecas/$id/movimentacoes',
              query: {'pagina': pagina, 'limite': tamanhoDaPagina},
            )
            as Map<String, dynamic>;
    return PaginaDeMovimentacoes(
      itens: [for (final item in corpo['itens'] as List) movimentacao(item)],
      total: corpo['total'] as int,
    );
  }
}
