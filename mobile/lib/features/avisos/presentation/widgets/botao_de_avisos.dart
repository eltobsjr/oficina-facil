import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/router/redirecionamento.dart';
import '../../../../core/theme/app_theme.dart';
import '../providers/avisos_providers.dart';

/// Atalho da barra global para T24, com a contagem dos avisos não lidos já carregados.
class BotaoDeAvisos extends ConsumerWidget {
  const BotaoDeAvisos({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final avisos = ref.watch(avisosProvider).value?.itens ?? const [];
    final naoLidos = avisos.where((a) => !a.lido).length;
    return IconButton(
      tooltip: switch (naoLidos) {
        0 => 'Avisos',
        1 => 'Avisos, 1 não lido',
        _ => 'Avisos, $naoLidos não lidos',
      },
      color: AppTheme.branco,
      onPressed: () {
        ref.invalidate(avisosProvider);
        context.go(AppRoutes.notificacoes);
      },
      icon: Badge.count(
        count: naoLidos,
        isLabelVisible: naoLidos > 0,
        child: const Icon(Icons.notifications_outlined),
      ),
    );
  }
}
