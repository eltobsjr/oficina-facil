class TotalPorNome {
  const TotalPorNome(this.nome, this.totalCentavos);

  final String nome;
  final int totalCentavos;
}

class OsFaturada {
  const OsFaturada({
    required this.id,
    required this.numero,
    required this.clienteNome,
    required this.totalCentavos,
  });

  final String id;
  final int numero;
  final String clienteNome;
  final int totalCentavos;
}

class Faturamento {
  const Faturamento({
    required this.totalCentavos,
    required this.quantidade,
    required this.ticketMedioCentavos,
    this.porForma = const [],
    this.porMecanico = const [],
    this.porServico = const [],
    this.ordens = const [],
  });

  final int totalCentavos;
  final int quantidade;
  final int ticketMedioCentavos;
  final List<TotalPorNome> porForma;
  final List<TotalPorNome> porMecanico;
  final List<TotalPorNome> porServico;
  final List<OsFaturada> ordens;
}
