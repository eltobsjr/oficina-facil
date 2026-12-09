import 'package:flutter_test/flutter_test.dart';
import 'package:oficina_facil/core/periodo.dart';
import 'package:oficina_facil/features/faturamento/domain/entities/faturamento.dart';
import 'package:oficina_facil/features/faturamento/domain/repositories/faturamento_repository.dart';
import 'package:oficina_facil/features/faturamento/presentation/providers/faturamento_providers.dart';

import '../../helpers/abrir_app.dart';
import '../../helpers/autenticacao_falsa.dart';

class _Falso implements FaturamentoRepository {
  final periodos = <Periodo>[];

  @override
  Future<Faturamento> consultar(Periodo periodo) async {
    periodos.add(periodo);
    return const Faturamento(
      totalCentavos: 12000,
      quantidade: 2,
      ticketMedioCentavos: 6000,
      porForma: [TotalPorNome('PIX', 12000)],
      porMecanico: [TotalPorNome('Davi', 12000)],
      ordens: [
        OsFaturada(
          id: 'o1',
          numero: 7,
          clienteNome: 'Cliente de teste',
          totalCentavos: 12000,
        ),
      ],
    );
  }
}

void main() {
  testWidgets('019 CA02 e CA04: mostra o total e o detalhamento', (
    tester,
  ) async {
    final falso = _Falso();
    await abrirApp(
      tester,
      autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioGerente),
      overrides: [faturamentoRepositoryProvider.overrideWithValue(falso)],
    );
    await tester.tap(find.text('Faturamento').first);
    await tester.pumpAndSettle();

    expect(find.textContaining('Ticket médio'), findsOneWidget);
    expect(find.text('Pix'), findsOneWidget);
    expect(find.text('Davi'), findsOneWidget);
    expect(find.text('OS 7 · Cliente de teste'), findsOneWidget);
    expect(falso.periodos.single.de.day, 1);
  });
}
