import 'orcamento.dart';

enum SituacaoDoComplemento {
  pedido,
  aprovado,
  recusado;

  static SituacaoDoComplemento fromApi(String valor) => switch (valor) {
    'PEDIDO' => pedido,
    'APROVADO' => aprovado,
    'RECUSADO' => recusado,
    _ => throw FormatException('Situação de complemento desconhecida: $valor'),
  };
}

/// Orçamento complementar pedido pelo mecânico durante a execução.
class Complemento {
  const Complemento({
    required this.id,
    required this.numero,
    required this.situacao,
    required this.pedido,
    required this.orcamento,
  });

  final String id;
  final int numero;
  final SituacaoDoComplemento situacao;

  /// O que o mecânico encontrou.
  final String pedido;
  final Orcamento orcamento;
}

/// Anotação do mecânico sobre o andamento.
class Observacao {
  const Observacao({
    required this.texto,
    required this.autorNome,
    required this.criadoEm,
  });

  final String texto;
  final String autorNome;
  final DateTime criadoEm;
}

/// Peça que o cliente aprovou, com quanto já foi lançado.
class PecaAprovada {
  const PecaAprovada({
    required this.pecaId,
    required this.descricao,
    required this.aprovada,
    required this.lancada,
  });

  final String pecaId;
  final String descricao;
  final int aprovada;
  final int lancada;

  int get disponivel => aprovada - lancada;
}

/// Lançamento de peça usada na OS.
class PecaUsada {
  const PecaUsada({
    required this.id,
    required this.descricao,
    required this.quantidade,
    required this.mecanicoNome,
  });

  final String id;
  final String descricao;
  final int quantidade;
  final String mecanicoNome;
}
