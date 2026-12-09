import '../../../../core/periodo.dart';
import 'status_ordem_servico.dart';

/// Filtros da busca de OS; o período vale para a data de abertura.
class FiltroDeOs {
  const FiltroDeOs({
    this.numero,
    this.cliente = '',
    this.placa = '',
    this.status,
    this.periodo,
  });

  final int? numero;
  final String cliente;
  final String placa;
  final StatusOrdemServico? status;
  final Periodo? periodo;

  bool get vazio =>
      numero == null &&
      cliente.isEmpty &&
      placa.isEmpty &&
      status == null &&
      periodo == null;
}

/// Uma mudança de estado da OS.
class Transicao {
  const Transicao({
    required this.para,
    required this.usuarioNome,
    required this.quando,
    this.motivo,
  });

  final StatusOrdemServico para;
  final String usuarioNome;
  final DateTime quando;
  final String? motivo;
}
