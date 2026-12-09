import 'package:flutter/material.dart';

import '../../../../core/formatacao/dinheiro.dart';
import '../../../../core/widgets/campo_dinheiro.dart';
import '../../domain/entities/solicitacao_de_desconto.dart';

class Decisao {
  const Decisao.aprovar(int this.descontoCentavos);
  const Decisao.recusar() : descontoCentavos = null;

  /// `null` na recusa.
  final int? descontoCentavos;
}

/// O gerente aprova o valor pedido ou um menor, ou recusa.
class DecisaoDialog extends StatefulWidget {
  const DecisaoDialog({super.key, required this.pedido});

  final SolicitacaoDeDesconto pedido;

  @override
  State<DecisaoDialog> createState() => _DecisaoDialogState();
}

class _DecisaoDialogState extends State<DecisaoDialog> {
  final _chave = GlobalKey<FormState>();
  late final _valor = TextEditingController(
    text: formatarCentavos(widget.pedido.descontoSolicitadoCentavos),
  );

  @override
  void dispose() {
    _valor.dispose();
    super.dispose();
  }

  void _aprovar() {
    if (!_chave.currentState!.validate()) return;
    Navigator.of(context).pop(Decisao.aprovar(centavosDoTexto(_valor.text)!));
  }

  @override
  Widget build(BuildContext context) {
    final pedido = widget.pedido;
    return AlertDialog(
      title: Text('Desconto da OS ${pedido.osNumero}'),
      scrollable: true,
      content: SizedBox(
        width: 400,
        child: Form(
          key: _chave,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 12,
            children: [
              Text('Pedido por ${pedido.atendenteNome}'),
              Text('Subtotal: ${formatarReais(pedido.subtotalCentavos)}'),
              Text(
                'Desconto pedido: '
                '${formatarReais(pedido.descontoSolicitadoCentavos)}',
              ),
              CampoDinheiro(
                rotulo: 'Desconto autorizado',
                controller: _valor,
                maximoCentavos: pedido.descontoSolicitadoCentavos,
                textInputAction: TextInputAction.done,
              ),
            ],
          ),
        ),
      ),
      actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Cancelar'),
        ),
        OutlinedButton(
          onPressed: () => Navigator.of(context).pop(const Decisao.recusar()),
          child: const Text('Recusar'),
        ),
        FilledButton(onPressed: _aprovar, child: const Text('Aprovar')),
      ],
    );
  }
}
