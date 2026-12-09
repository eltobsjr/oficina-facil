import 'package:flutter/material.dart';

import '../../../../core/formatacao/dinheiro.dart';
import '../../domain/entities/orcamento.dart';
import 'seletor_de_item.dart';

/// Lista de serviços e peças com quantidade, usada no diagnóstico e no orçamento.
class ItensEditaveis extends StatefulWidget {
  const ItensEditaveis({
    super.key,
    required this.itens,
    required this.aoMudar,
    this.enabled = true,
  });

  final List<ItemDoOrcamento> itens;
  final ValueChanged<List<ItemDoOrcamento>> aoMudar;
  final bool enabled;

  @override
  State<ItensEditaveis> createState() => _ItensEditaveisState();
}

class _ItensEditaveisState extends State<ItensEditaveis> {
  /// Saldo das peças escolhidas nesta tela, para avisar sem impedir (a peça pode ser comprada).
  final _saldos = <String, int>{};

  Future<void> _adicionar(TipoDeItem tipo) async {
    final opcao = await showDialog<OpcaoDeItem>(
      context: context,
      builder: (contexto) => AlertDialog(
        title: Text(
          tipo == TipoDeItem.servico ? 'Adicionar serviço' : 'Adicionar peça',
        ),
        content: SizedBox(
          width: 480,
          child: SeletorDeItem(
            tipo: tipo,
            aoSelecionar: (o) => Navigator.of(contexto).pop(o),
          ),
        ),
        actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
        actions: [
          OutlinedButton(
            onPressed: () => Navigator.of(contexto).pop(),
            child: const Text('Cancelar'),
          ),
        ],
      ),
    );
    if (opcao == null || !mounted) return;
    final saldo = opcao.saldo;
    if (saldo != null) _saldos[opcao.item.id] = saldo;
    final itens = [...widget.itens];
    final i = itens.indexWhere(
      (x) => x.tipo == opcao.item.tipo && x.id == opcao.item.id,
    );
    if (i < 0) {
      itens.add(opcao.item);
    } else {
      itens[i] = itens[i].comQuantidade(itens[i].quantidade + 1);
    }
    widget.aoMudar(itens);
  }

  void _mudarQuantidade(int indice, int quantidade) {
    final itens = [...widget.itens];
    if (quantidade < 1) {
      itens.removeAt(indice);
    } else {
      itens[indice] = itens[indice].comQuantidade(quantidade);
    }
    widget.aoMudar(itens);
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        for (final (indice, item) in widget.itens.indexed)
          _LinhaDeItem(
            item: item,
            saldo: _saldos[item.id],
            aoMudar: widget.enabled ? (q) => _mudarQuantidade(indice, q) : null,
          ),
        OutlinedButton(
          onPressed: widget.enabled
              ? () => _adicionar(TipoDeItem.servico)
              : null,
          child: const Text('Adicionar serviço'),
        ),
        OutlinedButton(
          onPressed: widget.enabled ? () => _adicionar(TipoDeItem.peca) : null,
          child: const Text('Adicionar peça'),
        ),
      ],
    );
  }
}

class _LinhaDeItem extends StatelessWidget {
  const _LinhaDeItem({required this.item, this.saldo, this.aoMudar});

  final ItemDoOrcamento item;
  final int? saldo;
  final ValueChanged<int>? aoMudar;

  @override
  Widget build(BuildContext context) {
    final textos = Theme.of(context).textTheme;
    final mudar = aoMudar;
    final emEstoque = saldo;
    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(item.descricao, style: textos.titleSmall),
              Text(
                '${item.quantidade} × '
                '${formatarReais(item.valorUnitarioCentavos)}',
                style: textos.bodySmall,
              ),
              if (emEstoque != null && emEstoque < item.quantidade)
                Text(
                  'Saldo insuficiente ($emEstoque em estoque).',
                  style: textos.bodySmall,
                ),
            ],
          ),
        ),
        IconButton(
          tooltip: 'Diminuir ${item.descricao}',
          onPressed: mudar == null ? null : () => mudar(item.quantidade - 1),
          icon: Icon(
            item.quantidade == 1 ? Icons.delete_outline : Icons.remove,
          ),
        ),
        IconButton(
          tooltip: 'Aumentar ${item.descricao}',
          onPressed: mudar == null ? null : () => mudar(item.quantidade + 1),
          icon: const Icon(Icons.add),
        ),
      ],
    );
  }
}
