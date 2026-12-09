String _dois(int n) => n.toString().padLeft(2, '0');

/// "01/12/2026".
String formatarData(DateTime dia) =>
    '${_dois(dia.day)}/${_dois(dia.month)}/${dia.year}';

/// Data e hora no fuso do aparelho: "01/12/2026 09:30".
String formatarDataHora(DateTime momento) {
  final local = momento.toLocal();
  return '${_dois(local.day)}/${_dois(local.month)}/${local.year} '
      '${_dois(local.hour)}:${_dois(local.minute)}';
}
