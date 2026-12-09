import 'execucao.dart';
import 'orcamento.dart';
import 'pagamento.dart';
import 'status_ordem_servico.dart';

/// Ordem de serviço como a lista e o detalhe a mostram. [queixa] e [quilometragemEntrada] só vêm
/// no detalhe; documento e telefone não vêm para o mecânico.
class OrdemServico {
  const OrdemServico({
    required this.id,
    required this.numero,
    required this.status,
    required this.abertaEm,
    required this.clienteNome,
    required this.placa,
    required this.marca,
    required this.modelo,
    this.queixa,
    this.diagnostico,
    this.itensDoDiagnostico = const [],
    this.orcamento,
    this.complementos = const [],
    this.observacoes = const [],
    this.pecasAprovadas = const [],
    this.pecasUsadas = const [],
    this.totalAPagarCentavos = 0,
    this.pagamentos = const [],
    this.motivoCancelamento,
    this.diagnosticoFinalizado = false,
    this.quilometragemEntrada,
    this.clienteDocumento,
    this.clienteTelefone,
  });

  final String id;
  final int numero;
  final StatusOrdemServico status;
  final DateTime abertaEm;
  final String clienteNome;
  final String placa;
  final String marca;
  final String modelo;
  final String? queixa;
  final String? diagnostico;
  final List<ItemDoOrcamento> itensDoDiagnostico;
  final Orcamento? orcamento;
  final List<Complemento> complementos;
  final List<Observacao> observacoes;
  final List<PecaAprovada> pecasAprovadas;
  final List<PecaUsada> pecasUsadas;

  /// Orçamento mais complementos aprovados, calculado pela API.
  final int totalAPagarCentavos;
  final List<Pagamento> pagamentos;
  final String? motivoCancelamento;

  /// Pode ser cancelada enquanto não foi entregue nem cancelada (RN05).
  bool get cancelavel =>
      status != StatusOrdemServico.entregue &&
      status != StatusOrdemServico.cancelada;

  /// O complemento que espera o cliente; há no máximo um, e só durante a execução.
  Complemento? get complementoPendente =>
      status != StatusOrdemServico.emExecucao
      ? null
      : complementos
            .where((c) => c.situacao == SituacaoDoComplemento.pedido)
            .firstOrNull;
  final bool diagnosticoFinalizado;
  final int? quilometragemEntrada;
  final String? clienteDocumento;
  final String? clienteTelefone;
}

class PaginaDeOs {
  const PaginaDeOs({
    required this.itens,
    required this.total,
    required this.pagina,
  });

  final List<OrdemServico> itens;
  final int total;
  final int pagina;
}

class DadosDaAbertura {
  const DadosDaAbertura({
    required this.clienteId,
    required this.veiculoId,
    required this.queixa,
    required this.quilometragemEntrada,
  });

  final String clienteId;
  final String veiculoId;
  final String queixa;
  final int quilometragemEntrada;
}

/// O veículo já tem uma OS em andamento.
class OsAtivaException implements Exception {
  const OsAtivaException({required this.id, required this.numero});

  final String id;
  final int numero;

  @override
  String toString() => 'OsAtivaException($numero)';
}
