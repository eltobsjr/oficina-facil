enum FormaDeContato {
  balcao,
  telefone;

  String toApi() => this == balcao ? 'BALCAO' : 'TELEFONE';
}

/// Resposta do cliente a um orçamento. Recusa leva [motivo].
class RespostaDoCliente {
  const RespostaDoCliente({
    required this.aprovada,
    required this.contato,
    required this.totalCentavos,
    this.motivo,
  });

  final bool aprovada;
  final FormaDeContato contato;

  /// Total mostrado ao atendente; a API recusa se já tiver mudado.
  final int totalCentavos;
  final String? motivo;
}
