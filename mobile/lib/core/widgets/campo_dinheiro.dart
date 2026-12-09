import 'package:flutter/material.dart';

import '../formatacao/dinheiro.dart';
import 'campo_rotulado.dart';
import 'mascara_formatter.dart';

/// Campo de valor em reais com máscara. O valor sai sempre em centavos inteiros (R15): use
/// [centavosDoTexto] sobre o texto do [controller]. A API valida de novo (R14).
class CampoDinheiro extends StatelessWidget {
  const CampoDinheiro({
    super.key,
    required this.rotulo,
    required this.controller,
    this.enabled = true,
    this.textInputAction = TextInputAction.next,
    this.mensagemDeVazio = 'Informe o valor',
    this.mensagemDeZero = 'O valor precisa ser maior que zero',
    this.permiteZero = false,
    this.maximoCentavos,
  });

  final String rotulo;
  final TextEditingController controller;
  final bool enabled;
  final TextInputAction textInputAction;
  final String mensagemDeVazio;
  final String mensagemDeZero;

  /// Com `true`, o valor zero é aceito (o padrão recusa, como nos preços do catálogo).
  final bool permiteZero;

  /// Maior valor aceito, se houver.
  final int? maximoCentavos;

  String? validar(String? valor) {
    final centavos = centavosDoTexto(valor ?? '');
    if (centavos == null) return mensagemDeVazio;
    if (centavos == 0 && !permiteZero) return mensagemDeZero;
    final maximo = maximoCentavos;
    if (maximo != null && centavos > maximo) {
      return 'O máximo é ${formatarReais(maximo)}';
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return CampoRotulado(
      rotulo: rotulo,
      child: TextFormField(
        controller: controller,
        enabled: enabled,
        keyboardType: TextInputType.number,
        textInputAction: textInputAction,
        inputFormatters: const [MascaraFormatter(formatarValorDigitado)],
        autovalidateMode: AutovalidateMode.onUserInteraction,
        decoration: const InputDecoration(prefixText: 'R\$ ', hintText: '0,00'),
        validator: validar,
      ),
    );
  }
}
