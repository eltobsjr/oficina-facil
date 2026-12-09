import 'package:flutter/material.dart';

import '../formatacao/data_hora.dart';
import '../periodo.dart';

/// Mostra o período escolhido e abre o calendário para trocá-lo.
class BotaoDePeriodo extends StatelessWidget {
  const BotaoDePeriodo({
    super.key,
    required this.periodo,
    required this.aoEscolher,
    this.semPeriodo = 'Qualquer período',
  });

  final Periodo? periodo;
  final ValueChanged<Periodo> aoEscolher;
  final String semPeriodo;

  @override
  Widget build(BuildContext context) {
    final atual = periodo;
    return OutlinedButton.icon(
      icon: const Icon(Icons.date_range_outlined),
      label: Text(
        atual == null
            ? semPeriodo
            : '${formatarData(atual.de)} a ${formatarData(atual.ate)}',
      ),
      onPressed: () async {
        final escolhido = await showDateRangePicker(
          context: context,
          firstDate: DateTime(2020),
          lastDate: DateTime(2100),
          initialDateRange: atual == null
              ? null
              : DateTimeRange(start: atual.de, end: atual.ate),
        );
        if (escolhido != null) {
          aoEscolher(Periodo(escolhido.start, escolhido.end));
        }
      },
    );
  }
}
