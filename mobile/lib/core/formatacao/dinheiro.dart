import 'documento.dart';

/// Maior quantidade de dígitos aceita no campo de valor (R$ 9.999.999,99), abaixo do limite do
/// inteiro de 32 bits que o banco guarda em centavos.
const _maximoDeDigitos = 9;

String _comMilhares(String inteiro) {
  final saida = StringBuffer();
  for (var i = 0; i < inteiro.length; i++) {
    if (i > 0 && (inteiro.length - i) % 3 == 0) saida.write('.');
    saida.write(inteiro[i]);
  }
  return saida.toString();
}

/// Valor em centavos como texto, sem o símbolo: 123456 vira "1.234,56".
String formatarCentavos(int centavos) {
  final negativo = centavos < 0;
  final absoluto = centavos.abs();
  final inteiro = _comMilhares((absoluto ~/ 100).toString());
  final fracao = (absoluto % 100).toString().padLeft(2, '0');
  return '${negativo ? '-' : ''}$inteiro,$fracao';
}

/// Valor em centavos para exibir: 8000 vira "R$ 80,00".
String formatarReais(int centavos) => 'R\$ ${formatarCentavos(centavos)}';

/// Máscara do campo de valor: cada dígito digitado entra pela direita, como em maquininha.
/// "8" vira "0,08" e "8000" vira "80,00". Sem dígitos, o campo fica vazio.
String formatarValorDigitado(String texto) {
  var digitos = somenteDigitos(texto);
  if (digitos.length > _maximoDeDigitos) {
    digitos = digitos.substring(0, _maximoDeDigitos);
  }
  if (digitos.isEmpty) return '';
  return formatarCentavos(int.parse(digitos));
}

/// Centavos do texto do campo, ou `null` se estiver vazio.
int? centavosDoTexto(String texto) {
  final digitos = somenteDigitos(texto);
  if (digitos.isEmpty) return null;
  return int.parse(digitos);
}
