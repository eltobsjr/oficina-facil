import '../../../core/network/api_client.dart';
import '../../../core/periodo.dart';
import '../domain/entities/faturamento.dart';
import '../domain/repositories/faturamento_repository.dart';

class FaturamentoRepositoryApi implements FaturamentoRepository {
  FaturamentoRepositoryApi(this._api);

  final ApiClient _api;

  static List<TotalPorNome> _grupos(Object? lista) => [
    for (final g in lista as List)
      TotalPorNome(g['nome'] as String, g['totalCentavos'] as int),
  ];

  @override
  Future<Faturamento> consultar(Periodo periodo) async {
    final corpo =
        await _api.chamar('GET', '/faturamento', query: periodo.paraConsulta())
            as Map<String, dynamic>;
    return Faturamento(
      totalCentavos: corpo['totalCentavos'] as int,
      quantidade: corpo['quantidade'] as int,
      ticketMedioCentavos: corpo['ticketMedioCentavos'] as int,
      porForma: _grupos(corpo['porForma']),
      porMecanico: _grupos(corpo['porMecanico']),
      porServico: _grupos(corpo['porServico']),
      ordens: [
        for (final o in corpo['ordens'] as List)
          OsFaturada(
            id: o['id'] as String,
            numero: o['numero'] as int,
            clienteNome: o['clienteNome'] as String,
            totalCentavos: o['totalCentavos'] as int,
          ),
      ],
    );
  }
}
