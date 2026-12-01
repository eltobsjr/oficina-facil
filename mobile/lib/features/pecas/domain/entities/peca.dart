/// Peça do catálogo e do estoque (UC04). Preço em centavos; o [saldo] só muda por movimentação.
class Peca {
  const Peca({
    required this.id,
    required this.codigo,
    required this.descricao,
    required this.precoCentavos,
    required this.saldo,
    required this.estoqueMinimo,
    required this.abaixoDoMinimo,
    required this.ativo,
  });

  final String id;
  final String codigo;
  final String descricao;
  final int precoCentavos;
  final int saldo;
  final int estoqueMinimo;

  /// Saldo menor que o estoque mínimo; a API decide, o app só destaca.
  final bool abaixoDoMinimo;
  final bool ativo;
}

/// Uma página da lista de peças.
class PaginaDePecas {
  const PaginaDePecas({
    required this.itens,
    required this.total,
    required this.pagina,
  });

  final List<Peca> itens;
  final int total;
  final int pagina;
}

/// Dados do formulário de peça. O saldo nunca é enviado: a peça nasce com zero.
class DadosDaPeca {
  const DadosDaPeca({
    required this.codigo,
    required this.descricao,
    required this.precoCentavos,
    required this.estoqueMinimo,
  });

  final String codigo;
  final String descricao;
  final int precoCentavos;
  final int estoqueMinimo;
}

/// O código já pertence a outra peça; [existente] é o cadastro que o usa.
class CodigoDePecaDuplicadoException implements Exception {
  const CodigoDePecaDuplicadoException(this.existente);

  final Peca existente;

  @override
  String toString() => 'CodigoDePecaDuplicadoException(${existente.id})';
}
