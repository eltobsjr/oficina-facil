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
    this.motivo,
  });

  final bool aprovada;
  final FormaDeContato contato;
  final String? motivo;
}
