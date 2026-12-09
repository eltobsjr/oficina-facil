import '../entities/solicitacao_de_desconto.dart';

/// Pedidos de desconto, só do gerente. Erros da API sobem como `ApiException`.
abstract interface class DescontosRepository {
  Future<PaginaDeSolicitacoes> listar({required int pagina});

  /// Sem [descontoAutorizadoCentavos], aprovar autoriza o valor pedido.
  Future<void> decidir(
    String id, {
    required bool aprovar,
    int? descontoAutorizadoCentavos,
  });
}
