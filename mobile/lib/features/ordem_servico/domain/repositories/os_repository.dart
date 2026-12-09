import '../entities/orcamento.dart';
import '../entities/ordem_servico.dart';
import '../entities/resposta_do_cliente.dart';

/// Ordens de serviço. Erros da API sobem como `ApiException`; veículo com OS em andamento sobe
/// como `OsAtivaException`.
abstract interface class OsRepository {
  Future<PaginaDeOs> listar({required int pagina});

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
  Future<OrdemServico> solicitarDesconto(String osId);

  Future<OrdemServico> responderOrcamento(
    String osId,
    RespostaDoCliente resposta,
  );

  /// Reabre o orçamento antes de o cliente responder.
  Future<OrdemServico> revisarOrcamento(String osId);
}
