import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/erro/mensagem_de_erro.dart';
import '../../../../core/formatacao/data_hora.dart';
import '../../../../core/formatacao/dinheiro.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/widgets/cartao_de_lista.dart';
import '../../../../core/widgets/chips.dart';
import '../../../../core/widgets/confirmar_dialog.dart';
import '../../../../core/widgets/estados.dart';
import '../../../../core/widgets/largura_maxima.dart';
import '../../../../core/widgets/lista_paginada_view.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../../avisos/presentation/providers/avisos_providers.dart';
import '../../../ordem_servico/domain/entities/orcamento.dart';
import '../../domain/entities/solicitacao_de_desconto.dart';
import '../providers/descontos_providers.dart';
import '../widgets/decisao_dialog.dart';

/// T18: pedidos de desconto, pendentes e decididos. Só o gerente.
class DescontosPage extends ConsumerWidget {
  const DescontosPage({super.key});

  Future<void> _decidir(
    BuildContext context,
    WidgetRef ref,
    SolicitacaoDeDesconto pedido,
  ) async {
    final decisao = await showDialog<Decisao>(
      context: context,
      builder: (_) => DecisaoDialog(pedido: pedido),
    );
    if (decisao == null || !context.mounted) return;
    final valor = decisao.descontoCentavos;
    if (valor == null &&
        !await confirmar(
          context,
          titulo: 'Recusar desconto',
          mensagem: 'O atendente será avisado da recusa.',
          rotuloConfirmar: 'Recusar desconto',
          destrutivo: true,
        )) {
      return;
    }
    if (!context.mounted) return;
    final mensageiro = ScaffoldMessenger.of(context);
    final container = ProviderScope.containerOf(context, listen: false);
    var mensagem = valor == null ? 'Desconto recusado.' : 'Desconto aprovado.';
    try {
      await ref
          .read(descontosRepositoryProvider)
          .decidir(
            pedido.id,
            aprovar: valor != null,
            descontoAutorizadoCentavos: valor,
          );
    } catch (erro) {
      mensagem = mensagemDeErro(erro);
    }
    container.invalidate(descontosListaProvider);
    mensageiro.showSnackBar(SnackBar(content: Text(mensagem)));
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    ref.listen(avisosProvider, (antes, depois) {
      if (avisoQueChegou(antes, depois) != null) {
        ref.invalidate(descontosListaProvider);
      }
    });
    final lista = ref.watch(descontosListaProvider);

    return TelaComSubBarra(
      titulo: 'Descontos',
      filho: LarguraMaxima(
        child: lista.when(
          loading: () => const Carregando(),
          error: (erro, _) => EstadoErro(
            mensagem: mensagemDeErro(erro),
            aoTentarDeNovo: () => ref.invalidate(descontosListaProvider),
          ),
          data: (dados) {
            if (dados.itens.isEmpty) {
              return const EstadoVazio(
                mensagem: 'Nenhum pedido de desconto.',
                icone: Icons.percent,
              );
            }
            return Padding(
              padding: const EdgeInsets.only(top: 16),
              child: ListaPaginadaView<SolicitacaoDeDesconto>(
                dados: dados,
                aoCarregarMais: ref
                    .read(descontosListaProvider.notifier)
                    .carregarMais,
                aoAtualizar: () => ref.refresh(descontosListaProvider.future),
                itemBuilder: (context, pedido) => _Pedido(
                  pedido: pedido,
                  // Decidido ou desatualizado só leva à OS.
                  aoTocar: () => pedido.decidivel
                      ? _decidir(context, ref, pedido)
                      : context.go(AppRoutes.os(pedido.osId)),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _Pedido extends StatelessWidget {
  const _Pedido({required this.pedido, required this.aoTocar});

  final SolicitacaoDeDesconto pedido;
  final VoidCallback aoTocar;

  @override
  Widget build(BuildContext context) {
    final autorizado = pedido.descontoAutorizadoCentavos;
    return CartaoDeLista(
      aoTocar: aoTocar,
      titulo:
          'OS ${pedido.osNumero} · '
          '${formatarReais(pedido.descontoSolicitadoCentavos)}',
      apoio: [
        '${pedido.atendenteNome} · ${formatarDataHora(pedido.criadoEm)}',
        'Subtotal ${formatarReais(pedido.subtotalCentavos)}',
        if (autorizado != null) 'Autorizado ${formatarReais(autorizado)}',
      ].join('\n'),
      fim: ChipDeEstado(switch (pedido.status) {
        StatusDaAutorizacao.pendente =>
          pedido.decidivel ? 'Pendente' : 'Desatualizado',
        StatusDaAutorizacao.aprovada => 'Aprovado',
        StatusDaAutorizacao.recusada => 'Recusado',
      }),
    );
  }
}
