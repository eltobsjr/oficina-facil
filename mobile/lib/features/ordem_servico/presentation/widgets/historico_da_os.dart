import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/erro/mensagem_de_erro.dart';
import '../../../../core/formatacao/data_hora.dart';
import '../providers/os_providers.dart';
import 'status_rotulo.dart';

/// Quem levou a OS a cada estado, e quando.
class HistoricoDaOs extends ConsumerWidget {
  const HistoricoDaOs({super.key, required this.osId});

  final String osId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('Histórico', style: Theme.of(context).textTheme.titleMedium),
        ...ref
            .watch(osHistoricoProvider(osId))
            .when(
              loading: () => const [LinearProgressIndicator()],
              error: (erro, _) => [Text(mensagemDeErro(erro))],
              data: (passos) => [
                for (final p in passos)
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Text(
                      [
                        '${p.para.rotulo} · ${p.usuarioNome} · '
                            '${formatarDataHora(p.quando)}',
                        ?p.motivo,
                      ].join('\n'),
                    ),
                  ),
              ],
            ),
      ],
    );
  }
}
