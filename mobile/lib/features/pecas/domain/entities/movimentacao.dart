import 'peca.dart';

enum TipoDeMovimentacao { entrada, baixa, estorno }

/// Uma linha do razão do estoque (UC18).
class Movimentacao {
  const Movimentacao({
    required this.id,
    required this.tipo,
    required this.quantidade,
    required this.criadoEm,
    this.custoUnitarioCentavos,
    this.documentoOrigem,
  });

  final String id;
  final TipoDeMovimentacao tipo;
  final int quantidade;
  final int? custoUnitarioCentavos;
  final String? documentoOrigem;
  final DateTime criadoEm;
}

class PaginaDeMovimentacoes {
  const PaginaDeMovimentacoes({required this.itens, required this.total});

  final List<Movimentacao> itens;
  final int total;
}

/// Dados do formulário de entrada no estoque.
class DadosDaEntrada {
  const DadosDaEntrada({
    required this.quantidade,
    required this.custoUnitarioCentavos,
    required this.documentoOrigem,
  });

  final int quantidade;
  final int custoUnitarioCentavos;
  final String documentoOrigem;
}

/// Resultado da entrada: a peça já com o saldo novo.
class EntradaRegistrada {
  const EntradaRegistrada({required this.peca, required this.movimentacao});

  final Peca peca;
  final Movimentacao movimentacao;
}
