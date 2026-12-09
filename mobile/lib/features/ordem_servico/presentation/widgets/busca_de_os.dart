import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../../core/periodo.dart';
import '../../../../core/widgets/botao_de_periodo.dart';
import '../../domain/entities/consulta.dart';
import '../../domain/entities/status_ordem_servico.dart';
import 'status_rotulo.dart';

/// Filtros da lista de OS, recolhidos até a pessoa querer buscar.
class BuscaDeOs extends StatefulWidget {
  const BuscaDeOs({
    super.key,
    required this.inicial,
    required this.aoBuscar,
    this.daFila = false,
  });

  /// Na fila do mecânico não há busca por cliente nem por período (UC16).
  final bool daFila;

  final FiltroDeOs inicial;
  final ValueChanged<FiltroDeOs> aoBuscar;

  @override
  State<BuscaDeOs> createState() => _BuscaDeOsState();
}

class _BuscaDeOsState extends State<BuscaDeOs> {
  late final _numero = TextEditingController(
    text: widget.inicial.numero?.toString(),
  );
  late final _cliente = TextEditingController(text: widget.inicial.cliente);
  late final _placa = TextEditingController(text: widget.inicial.placa);
  late StatusOrdemServico? _status = widget.inicial.status;
  late Periodo? _periodo = widget.inicial.periodo;

  /// Recria o seletor de estado ao limpar.
  var _versao = 0;

  @override
  void dispose() {
    _numero.dispose();
    _cliente.dispose();
    _placa.dispose();
    super.dispose();
  }

  void _buscar() => widget.aoBuscar(
    FiltroDeOs(
      numero: int.tryParse(_numero.text),
      cliente: _cliente.text.trim(),
      placa: _placa.text.trim(),
      status: _status,
      periodo: _periodo,
    ),
  );

  void _limpar() {
    _numero.clear();
    _cliente.clear();
    _placa.clear();
    setState(() {
      _status = null;
      _periodo = null;
      _versao++;
    });
    _buscar();
  }

  @override
  Widget build(BuildContext context) {
    // Material próprio: a lista fica montada por baixo do detalhe, e o realce do
    // item não pode ser pintado no Material da casca.
    return Material(
      type: MaterialType.transparency,
      child: ExpansionTile(
        title: const Text('Buscar'),
        leading: const Icon(Icons.search),
        childrenPadding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
        expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Altura limitada para o formulário não empurrar a lista em telas baixas.
          ConstrainedBox(
            constraints: BoxConstraints(
              maxHeight: MediaQuery.sizeOf(context).height * 0.5,
            ),
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 12,
                children: [
                  TextField(
                    controller: _numero,
                    keyboardType: TextInputType.number,
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(9),
                    ],
                    decoration: const InputDecoration(
                      labelText: 'Número da OS',
                    ),
                    onSubmitted: (_) => _buscar(),
                  ),
                  if (!widget.daFila)
                    TextField(
                      controller: _cliente,
                      maxLength: 100,
                      decoration: const InputDecoration(
                        labelText: 'Nome do cliente',
                        counterText: '',
                      ),
                      onSubmitted: (_) => _buscar(),
                    ),
                  TextField(
                    controller: _placa,
                    maxLength: 8,
                    decoration: const InputDecoration(
                      labelText: 'Placa',
                      counterText: '',
                    ),
                    onSubmitted: (_) => _buscar(),
                  ),
                  DropdownButtonFormField<StatusOrdemServico?>(
                    key: ValueKey(_versao),
                    initialValue: _status,
                    decoration: const InputDecoration(labelText: 'Estado'),
                    items: [
                      const DropdownMenuItem(child: Text('Todos')),
                      for (final s in StatusOrdemServico.values)
                        DropdownMenuItem(value: s, child: Text(s.rotulo)),
                    ],
                    onChanged: (s) => _status = s,
                  ),
                  if (!widget.daFila)
                    BotaoDePeriodo(
                      periodo: _periodo,
                      semPeriodo: 'Qualquer data de abertura',
                      aoEscolher: (p) => setState(() => _periodo = p),
                    ),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      TextButton(
                        onPressed: _limpar,
                        child: const Text('Limpar'),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(
                        onPressed: _buscar,
                        child: const Text('Aplicar filtros'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
