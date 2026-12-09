import '../../../../core/periodo.dart';
import '../entities/faturamento.dart';

abstract interface class FaturamentoRepository {
  Future<Faturamento> consultar(Periodo periodo);
}
