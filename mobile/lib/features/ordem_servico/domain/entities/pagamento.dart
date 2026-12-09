enum FormaDePagamento {
  dinheiro,
  cartao,
  pix;

  String toApi() => name.toUpperCase();

  static FormaDePagamento fromApi(String valor) =>
      values.firstWhere((f) => f.toApi() == valor);
}

class Pagamento {
  const Pagamento({required this.forma, required this.valorCentavos});

  final FormaDePagamento forma;
  final int valorCentavos;
}
