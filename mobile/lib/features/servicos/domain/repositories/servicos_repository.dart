import '../entities/servico.dart';

/// Catálogo de serviços. O gerente cadastra e altera; o atendente só lista os ativos (a API
/// decide). Erros da API sobem como `ApiException`; código repetido sobe como
/// `CodigoDeServicoDuplicadoException`.
abstract interface class ServicosRepository {
  /// [somenteAtivos] só vale para o gerente; o atendente sempre recebe só os ativos.
  Future<PaginaDeServicos> listar(
    String busca, {
    required int pagina,
    bool? somenteAtivos,
  });

  Future<Servico> detalhar(String id);

  Future<Servico> criar(DadosDoServico dados);

  Future<Servico> alterar(String id, DadosDoServico dados);

  Future<Servico> inativar(String id);
}
