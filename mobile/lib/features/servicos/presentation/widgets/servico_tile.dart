import 'package:flutter/material.dart';

import '../../../../core/formatacao/dinheiro.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/cartao_de_lista.dart';
import '../../../../core/widgets/chips.dart';
import '../../domain/entities/servico.dart';

/// Uma linha da lista de serviços: descrição, código, valor e tempo, e se está inativo.
class ServicoTile extends StatelessWidget {
  const ServicoTile({super.key, required this.servico, required this.aoTocar});

  final Servico servico;
  final VoidCallback aoTocar;

  @override
  Widget build(BuildContext context) {
    return CartaoDeLista(
      aoTocar: aoTocar,
      inicio: const Icon(Icons.build_outlined),
      titulo: servico.descricao,
      apoio:
          '${servico.codigo} · ${formatarReais(servico.valorCentavos)} · ${servico.tempoEstimadoMin} min',
      apagado: !servico.ativo,
      fim: servico.ativo
          ? const Icon(Icons.chevron_right, color: AppTheme.textoSecundario)
          : const ChipDeEstado('Inativo'),
    );
  }
}
