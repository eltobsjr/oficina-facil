import '../../../ordem_servico/domain/entities/orcamento.dart';

/// Pedido de desconto como o gerente o vê.
class SolicitacaoDeDesconto {
  const SolicitacaoDeDesconto({
    required this.id,
    required this.osId,
    required this.osNumero,
    this.complementoNumero = 0,
    required this.atendenteNome,
    required this.status,
    required this.subtotalCentavos,
    required this.descontoSolicitadoCentavos,
    required this.decidivel,
    required this.criadoEm,
    this.descontoAutorizadoCentavos,
  });

  final String id;
  final String osId;
  final int osNumero;

  /// 0 = orçamento principal.
  final int complementoNumero;

  String get alvo => complementoNumero == 0
      ? 'OS $osNumero'
      : 'OS $osNumero · Complemento $complementoNumero';
  final String atendenteNome;
  final StatusDaAutorizacao status;
  final int subtotalCentavos;
  final int descontoSolicitadoCentavos;
  final int? descontoAutorizadoCentavos;

  /// Pendente e ainda válido para o orçamento atual.
  final bool decidivel;
  final DateTime criadoEm;
}

class PaginaDeSolicitacoes {
  const PaginaDeSolicitacoes({
    required this.itens,
    required this.total,
    required this.pagina,
  });

  final List<SolicitacaoDeDesconto> itens;
  final int total;
  final int pagina;
}
