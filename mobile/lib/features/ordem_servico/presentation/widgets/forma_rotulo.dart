import '../../domain/entities/pagamento.dart';

extension FormaDePagamentoRotulo on FormaDePagamento {
  String get rotulo => switch (this) {
    FormaDePagamento.dinheiro => 'Dinheiro',
    FormaDePagamento.cartao => 'Cartão',
    FormaDePagamento.pix => 'Pix',
  };
}
