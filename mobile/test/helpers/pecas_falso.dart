import 'package:oficina_facil/core/network/api_exception.dart';
import 'package:oficina_facil/features/pecas/domain/entities/movimentacao.dart';
import 'package:oficina_facil/features/pecas/domain/entities/peca.dart';
import 'package:oficina_facil/features/pecas/domain/repositories/pecas_repository.dart';

/// Todos os dados são fictícios (R28).
Peca peca(
  String id, {
  String? codigo,
  String? descricao,
  int precoCentavos = 4590,
  int saldo = 10,
  int estoqueMinimo = 5,
  bool ativo = true,
}) => Peca(
  id: id,
  codigo: codigo ?? 'PC-$id',
  descricao: descricao ?? 'Peça $id',
  precoCentavos: precoCentavos,
  saldo: saldo,
  estoqueMinimo: estoqueMinimo,
  abaixoDoMinimo: saldo < estoqueMinimo,
  ativo: ativo,
);

Peca _com(Peca p, {int? saldo, bool? ativo, DadosDaPeca? dados}) => Peca(
  id: p.id,
  codigo: dados?.codigo ?? p.codigo,
  descricao: dados?.descricao ?? p.descricao,
  precoCentavos: dados?.precoCentavos ?? p.precoCentavos,
  saldo: saldo ?? p.saldo,
  estoqueMinimo: dados?.estoqueMinimo ?? p.estoqueMinimo,
  abaixoDoMinimo:
      (saldo ?? p.saldo) < (dados?.estoqueMinimo ?? p.estoqueMinimo),
  ativo: ativo ?? p.ativo,
);

/// Repositório de peças em memória, com o razão e falhas injetáveis.
class PecasFalso implements PecasRepository {
  PecasFalso(List<Peca> iniciais) : pecas = [...iniciais];

  final List<Peca> pecas;
  final razao = <String, List<Movimentacao>>{};

  /// Falha lançada pela próxima operação (e só por ela).
  Object? falharNaProxima;

  final listagens = <(String, bool)>[];
  final criacoes = <DadosDaPeca>[];
  final alteracoes = <(String, DadosDaPeca)>[];
  final inativados = <String>[];
  final entradas = <(String, DadosDaEntrada)>[];

  void _falhaSeHouver() {
    final falha = falharNaProxima;
    if (falha != null) {
      falharNaProxima = null;
      throw falha;
    }
  }

  Peca _achar(String id) => pecas.firstWhere(
    (p) => p.id == id,
    orElse: () => throw const ApiException(
      status: 404,
      codigo: 'nao_encontrado',
      mensagem: 'Peça não encontrada',
    ),
  );

  void _trocar(Peca nova) =>
      pecas[pecas.indexWhere((p) => p.id == nova.id)] = nova;

  @override
  Future<PaginaDePecas> listar(
    String busca, {
    required int pagina,
    bool somenteAbaixoDoMinimo = false,
  }) async {
    listagens.add((busca, somenteAbaixoDoMinimo));
    _falhaSeHouver();
    final texto = busca.trim().toLowerCase();
    final filtradas = pecas
        .where(
          (p) =>
              (!somenteAbaixoDoMinimo || (p.ativo && p.abaixoDoMinimo)) &&
              (texto.isEmpty ||
                  p.codigo.toLowerCase().contains(texto) ||
                  p.descricao.toLowerCase().contains(texto)),
        )
        .toList();
    return PaginaDePecas(
      itens: filtradas,
      total: filtradas.length,
      pagina: pagina,
    );
  }

  @override
  Future<Peca> detalhar(String id) async {
    _falhaSeHouver();
    return _achar(id);
  }

  @override
  Future<Peca> criar(DadosDaPeca dados) async {
    _falhaSeHouver();
    criacoes.add(dados);
    for (final p in pecas) {
      if (p.codigo == dados.codigo) throw CodigoDePecaDuplicadoException(p);
    }
    final nova = Peca(
      id: 'nova-${pecas.length}',
      codigo: dados.codigo,
      descricao: dados.descricao,
      precoCentavos: dados.precoCentavos,
      saldo: 0,
      estoqueMinimo: dados.estoqueMinimo,
      abaixoDoMinimo: 0 < dados.estoqueMinimo,
      ativo: true,
    );
    pecas.add(nova);
    return nova;
  }

  @override
  Future<Peca> alterar(String id, DadosDaPeca dados) async {
    _falhaSeHouver();
    alteracoes.add((id, dados));
    final nova = _com(_achar(id), dados: dados);
    _trocar(nova);
    return nova;
  }

  @override
  Future<Peca> inativar(String id) async {
    _falhaSeHouver();
    inativados.add(id);
    final nova = _com(_achar(id), ativo: false);
    _trocar(nova);
    return nova;
  }

  @override
  Future<EntradaRegistrada> registrarEntrada(
    String id,
    DadosDaEntrada dados,
  ) async {
    _falhaSeHouver();
    entradas.add((id, dados));
    final nova = _com(_achar(id), saldo: _achar(id).saldo + dados.quantidade);
    _trocar(nova);
    final mov = Movimentacao(
      id: 'm${entradas.length}',
      tipo: TipoDeMovimentacao.entrada,
      quantidade: dados.quantidade,
      custoUnitarioCentavos: dados.custoUnitarioCentavos,
      documentoOrigem: dados.documentoOrigem,
      criadoEm: DateTime.utc(2026, 12, 1, 12),
    );
    razao.putIfAbsent(id, () => []).insert(0, mov);
    return EntradaRegistrada(peca: nova, movimentacao: mov);
  }

  @override
  Future<PaginaDeMovimentacoes> movimentacoes(
    String id, {
    required int pagina,
  }) async {
    _falhaSeHouver();
    final itens = razao[id] ?? [];
    return PaginaDeMovimentacoes(itens: itens, total: itens.length);
  }
}
