import '../../../core/network/api_client.dart';
import '../../../core/network/api_exception.dart';
import '../domain/entities/execucao.dart';
import '../domain/entities/orcamento.dart';
import '../domain/entities/consulta.dart';
import '../domain/entities/ordem_servico.dart';
import '../domain/entities/pagamento.dart';
import '../domain/entities/resposta_do_cliente.dart';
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
    final diagnostico = mapa['diagnostico'] as Map<String, dynamic>?;
    final orcamento = mapa['orcamento'] as Map<String, dynamic>?;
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
      diagnostico: diagnostico?['texto'] as String?,
      itensDoDiagnostico: _itens(diagnostico?['itens'] as List?),
      diagnosticoFinalizado: diagnostico?['finalizado'] as bool? ?? false,
      quilometragemEntrada: mapa['quilometragemEntrada'] as int?,
      orcamento: orcamento == null ? null : _orcamento(orcamento),
      complementos: [
        for (final c in mapa['complementos'] as List? ?? const [])
          Complemento(
            id: c['id'] as String,
            numero: c['numero'] as int,
            situacao: SituacaoDoComplemento.fromApi(c['situacao'] as String),
            pedido: c['pedido'] as String,
            orcamento: _orcamento(c as Map<String, dynamic>),
          ),
      ],
      pecasAprovadas: [
        for (final p in mapa['pecasAprovadas'] as List? ?? const [])
          PecaAprovada(
            pecaId: p['pecaId'] as String,
            descricao: p['descricao'] as String,
            aprovada: p['aprovada'] as int,
            lancada: p['lancada'] as int,
          ),
      ],
      pecasUsadas: [
        for (final p in mapa['pecasUsadas'] as List? ?? const [])
          PecaUsada(
            id: p['id'] as String,
            descricao: p['descricao'] as String,
            quantidade: p['quantidade'] as int,
            mecanicoNome: p['mecanicoNome'] as String,
          ),
      ],
      totalAPagarCentavos: mapa['totalAPagarCentavos'] as int? ?? 0,
      pagamentos: [
        for (final p in mapa['pagamentos'] as List? ?? const [])
          Pagamento(
            forma: FormaDePagamento.fromApi(p['forma'] as String),
            valorCentavos: p['valorCentavos'] as int,
          ),
      ],
      motivoCancelamento: mapa['motivoCancelamento'] as String?,
      observacoes: [
        for (final o in mapa['observacoes'] as List? ?? const [])
          Observacao(
            texto: o['texto'] as String,
            autorNome: o['autorNome'] as String,
            criadoEm: DateTime.parse(o['criadoEm'] as String),
          ),
      ],
    );
  }

  static Orcamento _orcamento(Map<String, dynamic> mapa) {
    final autorizacao = mapa['autorizacao'] as Map<String, dynamic>?;
    return Orcamento(
      descontoCentavos: mapa['descontoCentavos'] as int,
      itens: _itens(mapa['itens'] as List),
      autorizacao: autorizacao == null
          ? null
          : AutorizacaoDeDesconto(
              status: StatusDaAutorizacao.fromApi(
                autorizacao['status'] as String,
              ),
              descontoSolicitadoCentavos:
                  autorizacao['descontoSolicitadoCentavos'] as int,
              descontoAutorizadoCentavos:
                  autorizacao['descontoAutorizadoCentavos'] as int?,
            ),
    );
  }

  static List<ItemDoOrcamento> _itens(List? itens) => [
    for (final item in itens ?? const [])
      ItemDoOrcamento(
        tipo: TipoDeItem.fromApi(item['tipo'] as String),
        id: item['id'] as String,
        descricao: item['descricao'] as String,
        quantidade: item['quantidade'] as int,
        valorUnitarioCentavos: item['valorUnitarioCentavos'] as int,
      ),
  ];

  static List<Map<String, Object>> _pedidos(List<ItemDoOrcamento> itens) => [
    for (final i in itens)
      {'tipo': i.tipo.toApi(), 'id': i.id, 'quantidade': i.quantidade},
  ];

  @override
  Future<PaginaDeOs> listar({
    required int pagina,
    FiltroDeOs filtro = const FiltroDeOs(),
  }) async {
    final corpo =
        await _api.chamar(
              'GET',
              '/os',
              query: {
                'pagina': pagina,
                'limite': tamanhoDaPagina,
                'numero': ?filtro.numero,
                if (filtro.cliente.isNotEmpty) 'cliente': filtro.cliente,
                if (filtro.placa.isNotEmpty) 'placa': filtro.placa,
                'estado': ?filtro.status?.toApi(),
                ...?filtro.periodo?.paraConsulta(),
              },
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

  @override
  Future<OrdemServico> diagnosticar(
    String osId,
    String texto, {
    List<ItemDoOrcamento> itens = const [],
    required bool rascunho,
  }) async => ordem(
    await _api.chamar(
      rascunho ? 'PUT' : 'POST',
      '/os/$osId/diagnostico${rascunho ? '/rascunho' : ''}',
      corpo: {'texto': texto, 'itens': _pedidos(itens)},
    ),
  );

  @override
  Future<OrdemServico> orcar(String osId, Orcamento orcamento) async => ordem(
    await _api.chamar(
      'PUT',
      '/os/$osId/orcamento',
      corpo: _corpoDoOrcamento(orcamento),
    ),
  );

  @override
  Future<OrdemServico> confirmarOrcamento(String osId) async =>
      ordem(await _api.chamar('POST', '/os/$osId/orcamento/confirmar'));

  @override
  Future<OrdemServico> solicitarDesconto(
    String osId, {
    String? complementoId,
  }) async {
    final alvo = complementoId == null
        ? 'orcamento'
        : 'complementos/$complementoId';
    return ordem(
      await _api.chamar('POST', '/os/$osId/$alvo/solicitacao-desconto'),
    );
  }

  static Map<String, Object> _resposta(RespostaDoCliente r) => {
    'resultado': r.aprovada ? 'APROVADA' : 'RECUSADA',
    'canal': r.contato.toApi(),
    'totalCentavos': r.totalCentavos,
    'motivo': ?r.motivo,
  };

  @override
  Future<OrdemServico> responderOrcamento(
    String osId,
    RespostaDoCliente resposta,
  ) async => ordem(
    await _api.chamar(
      'POST',
      '/os/$osId/aprovacao',
      corpo: _resposta(resposta),
    ),
  );

  @override
  Future<OrdemServico> revisarOrcamento(String osId) async =>
      ordem(await _api.chamar('POST', '/os/$osId/orcamento/revisao'));

  static Map<String, Object> _corpoDoOrcamento(Orcamento o) => {
    'descontoCentavos': o.descontoCentavos,
    'itens': _pedidos(o.itens),
  };

  @override
  Future<OrdemServico> iniciarExecucao(String osId) async =>
      ordem(await _api.chamar('POST', '/os/$osId/execucao'));

  @override
  Future<OrdemServico> anotar(String osId, String texto) async => ordem(
    await _api.chamar('POST', '/os/$osId/observacoes', corpo: {'texto': texto}),
  );

  @override
  Future<OrdemServico> pedirComplemento(
    String osId,
    String texto,
    List<ItemDoOrcamento> itens,
  ) async => ordem(
    await _api.chamar(
      'POST',
      '/os/$osId/complementos',
      corpo: {'texto': texto, 'itens': _pedidos(itens)},
    ),
  );

  @override
  Future<OrdemServico> revisarComplemento(
    String osId,
    String complementoId,
    Orcamento orcamento,
  ) async => ordem(
    await _api.chamar(
      'PUT',
      '/os/$osId/complementos/$complementoId',
      corpo: _corpoDoOrcamento(orcamento),
    ),
  );

  @override
  Future<OrdemServico> responderComplemento(
    String osId,
    String complementoId,
    RespostaDoCliente resposta,
  ) async => ordem(
    await _api.chamar(
      'POST',
      '/os/$osId/complementos/$complementoId/resposta',
      corpo: _resposta(resposta),
    ),
  );

  @override
  Future<OrdemServico> lancarPeca(
    String osId,
    String pecaId,
    int quantidade,
  ) async => ordem(
    await _api.chamar(
      'POST',
      '/os/$osId/pecas-usadas',
      corpo: {'pecaId': pecaId, 'quantidade': quantidade},
    ),
  );

  @override
  Future<OrdemServico> estornarPeca(String osId, String pecaUsadaId) async =>
      ordem(await _api.chamar('DELETE', '/os/$osId/pecas-usadas/$pecaUsadaId'));

  @override
  Future<OrdemServico> concluir(String osId) async =>
      ordem(await _api.chamar('POST', '/os/$osId/concluir'));

  @override
  Future<OrdemServico> entregar(
    String osId,
    List<Pagamento> pagamentos,
  ) async => ordem(
    await _api.chamar(
      'POST',
      '/os/$osId/entregar',
      corpo: {
        'pagamentos': [
          for (final p in pagamentos)
            {'forma': p.forma.toApi(), 'valorCentavos': p.valorCentavos},
        ],
      },
    ),
  );

  @override
  Future<OrdemServico> cancelar(
    String osId,
    String motivo,
    Map<String, String> naoDevolver,
  ) async => ordem(
    await _api.chamar(
      'POST',
      '/os/$osId/cancelar',
      corpo: {
        'motivo': motivo,
        'naoDevolver': [
          for (final e in naoDevolver.entries)
            {'pecaUsadaId': e.key, 'motivo': e.value},
        ],
      },
    ),
  );

  @override
  Future<List<Transicao>> historico(String osId) async {
    final corpo =
        await _api.chamar('GET', '/os/$osId/historico') as Map<String, dynamic>;
    return [
      for (final t in corpo['itens'] as List)
        Transicao(
          para: StatusOrdemServico.fromApi(t['para'] as String),
          usuarioNome: t['usuarioNome'] as String,
          quando: DateTime.parse(t['criadoEm'] as String),
          motivo: t['motivo'] as String?,
        ),
    ];
  }
}
