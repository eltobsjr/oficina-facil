enum TipoDeAviso {
  osConcluida,
  saldoInsuficiente,
  descontoPendente,
  descontoDecidido,
  complementoPedido;

  static TipoDeAviso fromApi(String valor) => switch (valor) {
    'OS_CONCLUIDA' => osConcluida,
    'SALDO_INSUFICIENTE' => saldoInsuficiente,
    'DESCONTO_PENDENTE' => descontoPendente,
    'DESCONTO_DECIDIDO' => descontoDecidido,
    'COMPLEMENTO_PEDIDO' => complementoPedido,
    _ => throw FormatException('Tipo de aviso desconhecido: $valor'),
  };
}

class Aviso {
  const Aviso({
    required this.id,
    required this.tipo,
    required this.lido,
    required this.criadoEm,
    this.osId,
    this.osNumero,
  });

  final String id;
  final TipoDeAviso tipo;
  final bool lido;
  final DateTime criadoEm;
  final String? osId;
  final int? osNumero;

  Aviso marcadoComoLido() => Aviso(
    id: id,
    tipo: tipo,
    lido: true,
    criadoEm: criadoEm,
    osId: osId,
    osNumero: osNumero,
  );
}

class PaginaDeAvisos {
  const PaginaDeAvisos({
    required this.itens,
    required this.total,
    required this.pagina,
  });

  final List<Aviso> itens;
  final int total;
  final int pagina;
}
