/// Período em dias inteiros, usado na busca de OS e no faturamento.
class Periodo {
  const Periodo(this.de, this.ate);

  final DateTime de;
  final DateTime ate;

  /// Formato da API: `AAAA-MM-DD`.
  Map<String, String> paraConsulta() => {'de': _dia(de), 'ate': _dia(ate)};

  static String _dia(DateTime d) => d.toIso8601String().substring(0, 10);

  @override
  bool operator ==(Object other) =>
      other is Periodo && other.de == de && other.ate == ate;

  @override
  int get hashCode => Object.hash(de, ate);
}
