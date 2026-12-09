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

enum StatusDaAutorizacao {
  pendente,
  aprovada,
  recusada;

  static StatusDaAutorizacao fromApi(String valor) => switch (valor) {
    'PENDENTE' => pendente,
    'APROVADA' => aprovada,
    'RECUSADA' => recusada,
    _ => throw FormatException('Status de autorização desconhecido: $valor'),
  };
}

/// Pedido de desconto ao gerente, como vem junto do orçamento.
class AutorizacaoDeDesconto {
  const AutorizacaoDeDesconto({
    required this.status,
    required this.descontoSolicitadoCentavos,
    this.descontoAutorizadoCentavos,
  });

  final StatusDaAutorizacao status;
  final int descontoSolicitadoCentavos;
  final int? descontoAutorizadoCentavos;
}

class Orcamento {
  const Orcamento({
    required this.itens,
    this.descontoCentavos = 0,
    this.autorizacao,
  });

  final List<ItemDoOrcamento> itens;
  final int descontoCentavos;
  final AutorizacaoDeDesconto? autorizacao;

  int get subtotalCentavos =>
      itens.fold(0, (soma, i) => soma + i.quantidade * i.valorUnitarioCentavos);

  int get totalCentavos => subtotalCentavos - descontoCentavos;

  /// Acima de 10% (estritamente) precisa do gerente. A API é quem decide.
  bool get exigeAutorizacao => descontoCentavos * 100 > subtotalCentavos * 10;

  /// O pedido deste orçamento salvo, se ainda vale para os valores de [editado]. A recusa
  /// continua valendo enquanto o subtotal for o mesmo.
  AutorizacaoDeDesconto? autorizacaoPara(Orcamento editado) {
    final pedido = autorizacao;
    if (pedido == null || editado.subtotalCentavos != subtotalCentavos) {
      return null;
    }
    final desconto = switch (pedido.status) {
      StatusDaAutorizacao.recusada => editado.descontoCentavos,
      StatusDaAutorizacao.aprovada => pedido.descontoAutorizadoCentavos,
      StatusDaAutorizacao.pendente => pedido.descontoSolicitadoCentavos,
    };
    return desconto == editado.descontoCentavos ? pedido : null;
  }
}
