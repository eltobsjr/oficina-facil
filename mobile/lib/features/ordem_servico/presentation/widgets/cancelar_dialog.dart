import 'package:flutter/material.dart';

import '../../domain/entities/execucao.dart';

class Cancelamento {
  const Cancelamento(this.motivo, this.naoDevolver);

  final String motivo;

  /// Lançamento → motivo de a peça não voltar ao estoque.
  final Map<String, String> naoDevolver;
}

/// T22: motivo obrigatório e, havendo peças lançadas, quais não voltam ao estoque.
class CancelarDialog extends StatefulWidget {
  const CancelarDialog({super.key, required this.usadas});

  final List<PecaUsada> usadas;

  @override
  State<CancelarDialog> createState() => _CancelarDialogState();
}

class _CancelarDialogState extends State<CancelarDialog> {
  final _chave = GlobalKey<FormState>();
  final _motivo = TextEditingController();
  final _retidas = <String, TextEditingController>{};

  @override
  void dispose() {
    _motivo.dispose();
    for (final c in _retidas.values) {
      c.dispose();
    }
    super.dispose();
  }

  String? _obrigatorio(String? v) =>
      (v ?? '').trim().isEmpty ? 'Informe o motivo' : null;

  void _confirmar() {
    if (!_chave.currentState!.validate()) return;
    Navigator.of(context).pop(
      Cancelamento(_motivo.text.trim(), {
        for (final e in _retidas.entries) e.key: e.value.text.trim(),
      }),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Cancelar a OS?'),
      scrollable: true,
      content: SizedBox(
        width: 400,
        child: Form(
          key: _chave,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 12,
            children: [
              const Text('O cancelamento não pode ser desfeito.'),
              TextFormField(
                controller: _motivo,
                maxLength: 500,
                decoration: const InputDecoration(
                  labelText: 'Motivo do cancelamento',
                ),
                validator: _obrigatorio,
              ),
              if (widget.usadas.isNotEmpty)
                const Text(
                  'As peças lançadas voltam ao estoque. Marque as que não voltam.',
                ),
              for (final u in widget.usadas) ...[
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text('Não devolver ${u.quantidade} × ${u.descricao}'),
                  value: _retidas.containsKey(u.id),
                  onChanged: (marcada) => setState(() {
                    if (marcada!) {
                      _retidas[u.id] = TextEditingController();
                    } else {
                      _retidas.remove(u.id)?.dispose();
                    }
                  }),
                ),
                if (_retidas[u.id] case final campo?)
                  TextFormField(
                    controller: campo,
                    maxLength: 500,
                    decoration: const InputDecoration(
                      labelText: 'Por que não volta',
                    ),
                    validator: _obrigatorio,
                  ),
              ],
            ],
          ),
        ),
      ),
      actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Voltar'),
        ),
        FilledButton(
          onPressed: _confirmar,
          child: const Text('Confirmar cancelamento'),
        ),
      ],
    );
  }
}
