import 'package:flutter/material.dart';

import '../../../core/perfil.dart';
import '../../../core/router/redirecionamento.dart';

class Atalho {
  const Atalho({required this.rotulo, required this.rota, required this.icone});

  final String rotulo;
  final String rota;
  final IconData icone;
}

/// Atalhos da tela inicial de cada perfil. Só telas que já existem; cresce a cada fase.
List<Atalho> atalhosDoPerfil(Perfil perfil) {
  return [
    if (perfil != Perfil.almoxarife)
      const Atalho(
        rotulo: 'OS',
        rota: AppRoutes.ordens,
        icone: Icons.assignment_outlined,
      ),
    if (perfil == Perfil.atendente)
      const Atalho(
        rotulo: 'Clientes',
        rota: AppRoutes.clientes,
        icone: Icons.people_outline,
      ),
    if (perfil == Perfil.gerente)
      const Atalho(
        rotulo: 'Usuários',
        rota: AppRoutes.usuarios,
        icone: Icons.group_outlined,
      ),
    if (perfil == Perfil.gerente)
      const Atalho(
        rotulo: 'Serviços',
        rota: AppRoutes.servicos,
        icone: Icons.build_outlined,
      ),
    if (perfil == Perfil.gerente)
      const Atalho(
        rotulo: 'Descontos',
        rota: AppRoutes.descontos,
        icone: Icons.percent,
      ),
    if (perfil == Perfil.almoxarife)
      const Atalho(
        rotulo: 'Peças',
        rota: AppRoutes.pecas,
        icone: Icons.inventory_2_outlined,
      ),
  ];
}
