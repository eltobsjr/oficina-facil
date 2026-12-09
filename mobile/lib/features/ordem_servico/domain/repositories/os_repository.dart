import '../entities/orcamento.dart';
import '../entities/consulta.dart';
import '../entities/ordem_servico.dart';
import '../entities/pagamento.dart';
import '../entities/resposta_do_cliente.dart';

/// Ordens de serviço. Erros da API sobem como `ApiException`; veículo com OS em andamento sobe
/// como `OsAtivaException`.
abstract interface class OsRepository {
  Future<PaginaDeOs> listar({
    required int pagina,
    FiltroDeOs filtro = const FiltroDeOs(),
  });

  Future<List<Transicao>> historico(String osId);

  Future<OrdemServico> detalhar(String id);

  Future<OrdemServico> abrir(DadosDaAbertura dados);

  /// Registra o diagnóstico; com [rascunho], só guarda o texto e a OS continua aberta.
  Future<OrdemServico> diagnosticar(
    String osId,
    String texto, {
    List<ItemDoOrcamento> itens,
    required bool rascunho,
  });

  /// Grava itens e desconto; os valores são recalculados pela API.
  Future<OrdemServico> orcar(String osId, Orcamento orcamento);

  Future<OrdemServico> confirmarOrcamento(String osId);

  /// Pede ao gerente o desconto acima de 10% do orçamento já salvo.
  /// Com [complementoId], o pedido é do orçamento complementar.
  Future<OrdemServico> solicitarDesconto(String osId, {String? complementoId});

  Future<OrdemServico> responderOrcamento(
    String osId,
    RespostaDoCliente resposta,
  );

  /// Reabre o orçamento antes de o cliente responder.
  Future<OrdemServico> revisarOrcamento(String osId);

  Future<OrdemServico> iniciarExecucao(String osId);

  Future<OrdemServico> anotar(String osId, String texto);

  Future<OrdemServico> pedirComplemento(
    String osId,
    String texto,
    List<ItemDoOrcamento> itens,
  );

  Future<OrdemServico> revisarComplemento(
    String osId,
    String complementoId,
    Orcamento orcamento,
  );

  Future<OrdemServico> responderComplemento(
    String osId,
    String complementoId,
    RespostaDoCliente resposta,
  );

  Future<OrdemServico> lancarPeca(String osId, String pecaId, int quantidade);

  /// Remove o lançamento e devolve o saldo.
  Future<OrdemServico> estornarPeca(String osId, String pecaUsadaId);

  Future<OrdemServico> concluir(String osId);

  Future<OrdemServico> entregar(String osId, List<Pagamento> pagamentos);

  /// [naoDevolver] liga o lançamento ao motivo de a peça não voltar ao estoque.
  Future<OrdemServico> cancelar(
    String osId,
    String motivo,
    Map<String, String> naoDevolver,
  );
}
