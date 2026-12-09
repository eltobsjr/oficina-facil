enum TipoDeItem {
  servico,
  peca;

  String toApi() => this == servico ? 'SERVICO' : 'PECA';

  static TipoDeItem fromApi(String valor) => switch (valor) {
    'SERVICO' => servico,
    'PECA' => peca,
    _ => throw FormatException('Tipo de item desconhecido: $valor'),
  };
}

class ItemDoOrcamento {
  const ItemDoOrcamento({
    required this.tipo,
    required this.id,
    required this.descricao,
    required this.quantidade,
    required this.valorUnitarioCentavos,
  });

  final TipoDeItem tipo;

  /// Id do serviço ou da peça.
  final String id;
  final String descricao;
  final int quantidade;
  final int valorUnitarioCentavos;

  ItemDoOrcamento comQuantidade(int nova) => ItemDoOrcamento(
    tipo: tipo,
    id: id,
    descricao: descricao,
    quantidade: nova,
    valorUnitarioCentavos: valorUnitarioCentavos,
  );
}

class Orcamento {
  const Orcamento({required this.itens, this.descontoCentavos = 0});

  final List<ItemDoOrcamento> itens;
  final int descontoCentavos;

  int get subtotalCentavos =>
      itens.fold(0, (soma, i) => soma + i.quantidade * i.valorUnitarioCentavos);

  int get totalCentavos => subtotalCentavos - descontoCentavos;

  /// Acima de 10% (estritamente) precisa do gerente. A API é quem decide.
  bool get exigeAutorizacao => descontoCentavos * 100 > subtotalCentavos * 10;
}
