import 'package:flutter/material.dart';

import '../../domain/entities/execucao.dart';

/// Peças aprovadas (lançar) e já lançadas (remover), na execução.
class PecasDaExecucao extends StatelessWidget {
  const PecasDaExecucao({
    super.key,
    required this.aprovadas,
    required this.usadas,
    required this.aoLancar,
    required this.aoRemover,
    required this.enabled,
  });

  final List<PecaAprovada> aprovadas;
  final List<PecaUsada> usadas;
  final void Function(PecaAprovada peca, int quantidade) aoLancar;
  final void Function(PecaUsada usada) aoRemover;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('Peças', style: Theme.of(context).textTheme.titleMedium),
        if (aprovadas.isEmpty)
          const Text(
            'Nenhuma peça aprovada. Para usar uma, peça um orçamento complementar.',
          ),
        for (final p in aprovadas)
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(p.descricao),
            subtitle: Text('Lançadas ${p.lancada} de ${p.aprovada}'),
            trailing: p.disponivel > 0
                ? TextButton(
                    onPressed: enabled ? () => _perguntar(context, p) : null,
                    child: const Text('Lançar'),
                  )
                : null,
          ),
        for (final u in usadas)
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text('${u.quantidade} × ${u.descricao}'),
            subtitle: Text('Lançada por ${u.mecanicoNome}'),
            trailing: IconButton(
              tooltip: 'Remover ${u.descricao}',
              icon: const Icon(Icons.delete_outline),
              onPressed: enabled ? () => aoRemover(u) : null,
            ),
          ),
      ],
    );
  }

  Future<void> _perguntar(BuildContext context, PecaAprovada peca) async {
    var quantidade = peca.disponivel;
    final escolhida = await showDialog<int>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, redesenhar) => AlertDialog(
          title: Text(peca.descricao),
          content: DropdownButtonFormField<int>(
            initialValue: quantidade,
            decoration: const InputDecoration(labelText: 'Quantidade'),
            items: [
              for (var i = 1; i <= peca.disponivel; i++)
                DropdownMenuItem(value: i, child: Text('$i')),
            ],
            onChanged: (v) => redesenhar(() => quantidade = v!),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('Cancelar'),
            ),
            FilledButton(
              onPressed: () => Navigator.of(context).pop(quantidade),
              child: const Text('Lançar peça'),
            ),
          ],
        ),
      ),
    );
    if (escolhida != null) aoLancar(peca, escolhida);
  }
}
