import 'package:oficina_facil/features/descontos/domain/entities/solicitacao_de_desconto.dart';
import 'package:oficina_facil/features/descontos/domain/repositories/descontos_repository.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/orcamento.dart';

SolicitacaoDeDesconto solicitacao(String id, {int complementoNumero = 0}) =>
    SolicitacaoDeDesconto(
      id: id,
      osId: 'o1',
      osNumero: 7,
      complementoNumero: complementoNumero,
      atendenteNome: 'Ana Atendente',
      status: StatusDaAutorizacao.pendente,
      subtotalCentavos: 10000,
      descontoSolicitadoCentavos: 2000,
      decidivel: true,
      criadoEm: DateTime.utc(2026, 12, 8, 12),
    );

class DescontosFalso implements DescontosRepository {
  DescontosFalso([this.pedidos = const []]);

  final List<SolicitacaoDeDesconto> pedidos;
  final decisoes = <(String, bool, int?)>[];

  @override
  Future<PaginaDeSolicitacoes> listar({required int pagina}) async =>
      PaginaDeSolicitacoes(
        itens: pedidos,
        total: pedidos.length,
        pagina: pagina,
      );

  @override
  Future<void> decidir(
    String id, {
    required bool aprovar,
    int? descontoAutorizadoCentavos,
  }) async {
    decisoes.add((id, aprovar, descontoAutorizadoCentavos));
  }
}
