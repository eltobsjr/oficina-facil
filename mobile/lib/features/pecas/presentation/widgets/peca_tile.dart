import 'package:flutter/material.dart';

import '../../../../core/formatacao/dinheiro.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/cartao_de_lista.dart';
import '../../../../core/widgets/chips.dart';
import '../../domain/entities/peca.dart';

/// Uma linha da lista de peças: descrição, código, preço e saldo. "Estoque baixo" e "Inativa"
/// vêm como texto, nunca só como cor.
class PecaTile extends StatelessWidget {
  const PecaTile({super.key, required this.peca, required this.aoTocar});

  final Peca peca;
  final VoidCallback aoTocar;

  @override
  Widget build(BuildContext context) {
    final String? estado = !peca.ativo
        ? 'Inativa'
        : peca.abaixoDoMinimo
        ? 'Estoque baixo'
        : null;
    return CartaoDeLista(
      aoTocar: aoTocar,
      inicio: const Icon(Icons.inventory_2_outlined),
      titulo: peca.descricao,
      apoio:
          '${peca.codigo} · ${formatarReais(peca.precoCentavos)} · saldo ${peca.saldo}',
      apagado: !peca.ativo,
      fim: estado == null
          ? const Icon(Icons.chevron_right, color: AppTheme.textoSecundario)
          : ChipDeEstado(estado),
    );
  }
}
