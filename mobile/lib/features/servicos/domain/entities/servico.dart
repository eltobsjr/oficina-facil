/// Serviço do catálogo da oficina (UC05). O valor da mão de obra é em centavos inteiros.
class Servico {
  const Servico({
    required this.id,
    required this.codigo,
    required this.descricao,
    required this.valorCentavos,
    required this.tempoEstimadoMin,
    required this.ativo,
  });

  final String id;
  final String codigo;
  final String descricao;
  final int valorCentavos;
  final int tempoEstimadoMin;
  final bool ativo;
}

/// Uma página da lista de serviços.
class PaginaDeServicos {
  const PaginaDeServicos({
    required this.itens,
    required this.total,
    required this.pagina,
  });

  final List<Servico> itens;
  final int total;
  final int pagina;
}

/// Dados do formulário de serviço.
class DadosDoServico {
  const DadosDoServico({
    required this.codigo,
    required this.descricao,
    required this.valorCentavos,
    required this.tempoEstimadoMin,
  });

  final String codigo;
  final String descricao;
  final int valorCentavos;
  final int tempoEstimadoMin;
}

/// O código já pertence a outro serviço; [existente] é o cadastro que o usa.
class CodigoDeServicoDuplicadoException implements Exception {
  const CodigoDeServicoDuplicadoException(this.existente);

  final Servico existente;

  @override
  String toString() => 'CodigoDeServicoDuplicadoException(${existente.id})';
}
