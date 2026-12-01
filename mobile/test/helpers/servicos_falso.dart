import 'package:oficina_facil/core/network/api_exception.dart';
import 'package:oficina_facil/features/servicos/domain/entities/servico.dart';
import 'package:oficina_facil/features/servicos/domain/repositories/servicos_repository.dart';

/// Todos os dados são fictícios (R28).
Servico servico(
  String id, {
  String? codigo,
  String? descricao,
  int valorCentavos = 8000,
  int tempoEstimadoMin = 30,
  bool ativo = true,
}) => Servico(
  id: id,
  codigo: codigo ?? 'SRV-$id',
  descricao: descricao ?? 'Serviço $id',
  valorCentavos: valorCentavos,
  tempoEstimadoMin: tempoEstimadoMin,
  ativo: ativo,
);

/// Repositório de serviços em memória, com registro das chamadas e falhas injetáveis.
class ServicosFalso implements ServicosRepository {
  ServicosFalso(List<Servico> iniciais, {this.tamanhoDaPagina = 20})
    : servicos = [...iniciais];

  final List<Servico> servicos;
  final int tamanhoDaPagina;

  /// Falha lançada pela próxima operação (e só por ela).
  Object? falharNaProxima;

  final listagens = <(String, int)>[];
  final criacoes = <DadosDoServico>[];
  final alteracoes = <(String, DadosDoServico)>[];
  final inativados = <String>[];

  void _falhaSeHouver() {
    final falha = falharNaProxima;
    if (falha != null) {
      falharNaProxima = null;
      throw falha;
    }
  }

  Servico _achar(String id) => servicos.firstWhere(
    (s) => s.id == id,
    orElse: () => throw const ApiException(
      status: 404,
      codigo: 'nao_encontrado',
      mensagem: 'Serviço não encontrado',
    ),
  );

  Servico? _comCodigo(String codigo) {
    for (final s in servicos) {
      if (s.codigo == codigo) return s;
    }
    return null;
  }

  @override
  Future<PaginaDeServicos> listar(
    String busca, {
    required int pagina,
    bool? somenteAtivos,
  }) async {
    listagens.add((busca, pagina));
    _falhaSeHouver();
    final texto = busca.trim().toLowerCase();
    final filtrados = servicos
        .where(
          (s) =>
              (somenteAtivos == null || s.ativo == somenteAtivos) &&
              (texto.isEmpty ||
                  s.codigo.toLowerCase().contains(texto) ||
                  s.descricao.toLowerCase().contains(texto)),
        )
        .toList();
    final inicio = (pagina - 1) * tamanhoDaPagina;
    return PaginaDeServicos(
      itens: filtrados.skip(inicio).take(tamanhoDaPagina).toList(),
      total: filtrados.length,
      pagina: pagina,
    );
  }

  @override
  Future<Servico> detalhar(String id) async {
    _falhaSeHouver();
    return _achar(id);
  }

  @override
  Future<Servico> criar(DadosDoServico dados) async {
    _falhaSeHouver();
    criacoes.add(dados);
    final existente = _comCodigo(dados.codigo);
    if (existente != null) throw CodigoDeServicoDuplicadoException(existente);
    final novo = Servico(
      id: 'novo-${servicos.length}',
      codigo: dados.codigo,
      descricao: dados.descricao,
      valorCentavos: dados.valorCentavos,
      tempoEstimadoMin: dados.tempoEstimadoMin,
      ativo: true,
    );
    servicos.add(novo);
    return novo;
  }

  @override
  Future<Servico> alterar(String id, DadosDoServico dados) async {
    _falhaSeHouver();
    alteracoes.add((id, dados));
    final atual = _achar(id);
    final novo = Servico(
      id: atual.id,
      codigo: dados.codigo,
      descricao: dados.descricao,
      valorCentavos: dados.valorCentavos,
      tempoEstimadoMin: dados.tempoEstimadoMin,
      ativo: atual.ativo,
    );
    servicos[servicos.indexWhere((s) => s.id == id)] = novo;
    return novo;
  }

  @override
  Future<Servico> inativar(String id) async {
    _falhaSeHouver();
    inativados.add(id);
    final atual = _achar(id);
    final novo = Servico(
      id: atual.id,
      codigo: atual.codigo,
      descricao: atual.descricao,
      valorCentavos: atual.valorCentavos,
      tempoEstimadoMin: atual.tempoEstimadoMin,
      ativo: false,
    );
    servicos[servicos.indexWhere((s) => s.id == id)] = novo;
    return novo;
  }
}
