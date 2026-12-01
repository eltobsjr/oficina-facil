import '../entities/movimentacao.dart';
import '../entities/peca.dart';

/// Peças e estoque (almoxarife). Erros da API sobem como `ApiException`; código repetido sobe
/// como `CodigoDePecaDuplicadoException`.
abstract interface class PecasRepository {
  Future<PaginaDePecas> listar(
    String busca, {
    required int pagina,
    bool somenteAbaixoDoMinimo = false,
  });

  Future<Peca> detalhar(String id);

  Future<Peca> criar(DadosDaPeca dados);

  Future<Peca> alterar(String id, DadosDaPeca dados);

  Future<Peca> inativar(String id);

  Future<EntradaRegistrada> registrarEntrada(String id, DadosDaEntrada dados);

  Future<PaginaDeMovimentacoes> movimentacoes(String id, {required int pagina});
}
