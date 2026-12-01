import 'package:flutter_test/flutter_test.dart';
import 'package:oficina_facil/core/formatacao/dinheiro.dart';

void main() {
  group('formatarReais', () {
    test('mostra centavos e separador de milhar', () {
      expect(formatarReais(0), 'R\$ 0,00');
      expect(formatarReais(5), 'R\$ 0,05');
      expect(formatarReais(8000), 'R\$ 80,00');
      expect(formatarReais(123456), 'R\$ 1.234,56');
      expect(formatarReais(100000000), 'R\$ 1.000.000,00');
    });
  });

  group('formatarValorDigitado', () {
    test('cada dígito entra pela direita', () {
      expect(formatarValorDigitado('8'), '0,08');
      expect(formatarValorDigitado('80'), '0,80');
      expect(formatarValorDigitado('8000'), '80,00');
      expect(formatarValorDigitado('123456'), '1.234,56');
    });

    test('ignora o que não é dígito e vazio fica vazio', () {
      expect(formatarValorDigitado(''), '');
      expect(formatarValorDigitado('abc'), '');
      expect(formatarValorDigitado('1.234,56'), '1.234,56');
    });

    test('limita a quantidade de dígitos', () {
      expect(formatarValorDigitado('12345678901234'), '1.234.567,89');
    });
  });

  group('centavosDoTexto', () {
    test('devolve inteiro em centavos, sem passar por double', () {
      expect(centavosDoTexto('80,00'), 8000);
      expect(centavosDoTexto('1.234,56'), 123456);
      expect(centavosDoTexto('0,00'), 0);
      expect(centavosDoTexto(''), isNull);
    });

    test('ida e volta com o formatador não perde centavo', () {
      for (final c in [1, 99, 100, 101, 999999, 123456789]) {
        expect(centavosDoTexto(formatarCentavos(c)), c);
      }
    });
  });
}
