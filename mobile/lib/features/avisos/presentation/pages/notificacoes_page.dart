import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/erro/mensagem_de_erro.dart';
import '../../../../core/formatacao/data_hora.dart';
import '../../../../core/perfil.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/widgets/cartao_de_lista.dart';
import '../../../../core/widgets/chips.dart';
import '../../../../core/widgets/estados.dart';
import '../../../../core/widgets/largura_maxima.dart';
import '../../../../core/widgets/lista_paginada_view.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../../autenticacao/presentation/providers/sessao_provider.dart';
import '../../domain/entities/aviso.dart';
import '../providers/avisos_providers.dart';

/// T24: avisos do próprio usuário. Tocar marca como lido e abre a tela do assunto.
class NotificacoesPage extends ConsumerWidget {
  const NotificacoesPage({super.key});

  Future<void> _abrir(BuildContext context, WidgetRef ref, Aviso aviso) async {
    final perfil = ref.read(sessaoProvider).value!.perfil;
    final destino = _destino(aviso, perfil);
    final roteador = GoRouter.of(context);
    final mensageiro = ScaffoldMessenger.of(context);
    if (!aviso.lido) {
      try {
        await ref.read(avisosProvider.notifier).marcarLido(aviso.id);
      } catch (erro) {
        mensageiro.showSnackBar(SnackBar(content: Text(mensagemDeErro(erro))));
      }
    }
    if (destino != null) roteador.go(destino);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lista = ref.watch(avisosProvider);

    return TelaComSubBarra(
      titulo: 'Notificações',
      aoVoltar: () => context.go(AppRoutes.inicio),
      filho: LarguraMaxima(
        child: lista.when(
          loading: () => const Carregando(),
          error: (erro, _) => EstadoErro(
            mensagem: mensagemDeErro(erro),
            aoTentarDeNovo: () => ref.invalidate(avisosProvider),
          ),
          data: (dados) {
            if (dados.itens.isEmpty) {
              return const EstadoVazio(
                mensagem: 'Nenhum aviso por enquanto.',
                icone: Icons.notifications_none,
              );
            }
            return Padding(
              padding: const EdgeInsets.only(top: 16),
              child: ListaPaginadaView<Aviso>(
                dados: dados,
                aoCarregarMais: ref.read(avisosProvider.notifier).carregarMais,
                aoAtualizar: () => ref.refresh(avisosProvider.future),
                itemBuilder: (context, aviso) => CartaoDeLista(
                  aoTocar: () => _abrir(context, ref, aviso),
                  titulo: _titulo(aviso.tipo),
                  apoio: [
                    if (aviso.osNumero != null) 'OS ${aviso.osNumero}',
                    formatarDataHora(aviso.criadoEm),
                  ].join(' · '),
                  apagado: aviso.lido,
                  fim: aviso.lido ? null : const ChipDeEstado('Novo'),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

String _titulo(TipoDeAviso tipo) => switch (tipo) {
  TipoDeAviso.osConcluida => 'OS concluída',
  TipoDeAviso.saldoInsuficiente => 'Saldo insuficiente',
  TipoDeAviso.descontoPendente => 'Desconto aguardando decisão',
  TipoDeAviso.descontoDecidido => 'Desconto decidido',
  TipoDeAviso.complementoPedido => 'Orçamento complementar pedido',
};

String? _destino(Aviso aviso, Perfil perfil) {
  if (aviso.tipo == TipoDeAviso.descontoPendente) return AppRoutes.descontos;
  // O almoxarife não abre OS: o assunto dele é o estoque.
  if (perfil == Perfil.almoxarife) return AppRoutes.pecas;
  final osId = aviso.osId;
  if (osId == null) return null;
  return aviso.tipo == TipoDeAviso.descontoDecidido
      ? AppRoutes.orcamento(osId)
      : AppRoutes.os(osId);
}
