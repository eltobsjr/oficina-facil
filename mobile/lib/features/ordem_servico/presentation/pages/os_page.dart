import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/erro/mensagem_de_erro.dart';
import '../../../../core/perfil.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/widgets/cartao_de_lista.dart';
import '../../../../core/widgets/chips.dart';
import '../../../../core/widgets/estados.dart';
import '../../../../core/widgets/largura_maxima.dart';
import '../../../../core/widgets/lista_paginada_view.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../../autenticacao/presentation/providers/sessao_provider.dart';
import '../../domain/entities/ordem_servico.dart';
import '../providers/os_providers.dart';
import '../widgets/busca_de_os.dart';
import '../widgets/status_rotulo.dart';

/// T14: lista de OS, da mais nova para a mais antiga. Só o atendente abre OS.
class OsPage extends ConsumerWidget {
  const OsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final perfil = ref.watch(sessaoProvider).value?.perfil;
    final atendente = perfil == Perfil.atendente;
    final lista = ref.watch(osListaProvider);

    return TelaComSubBarra(
      titulo: 'Ordens de serviço',
      rotuloAcao: atendente ? 'Abrir OS' : null,
      aoAcionar: atendente ? () => context.go(AppRoutes.osNova) : null,
      filho: LarguraMaxima(
        child: Column(
          children: [
            BuscaDeOs(
              daFila: perfil == Perfil.mecanico,
              inicial: ref.read(filtroDeOsProvider),
              aoBuscar: ref.read(filtroDeOsProvider.notifier).aplicar,
            ),
            Expanded(
              child: lista.when(
                loading: () => const Carregando(),
                error: (erro, _) => EstadoErro(
                  mensagem: mensagemDeErro(erro),
                  aoTentarDeNovo: () => ref.invalidate(osListaProvider),
                ),
                data: (dados) {
                  if (dados.itens.isEmpty) {
                    return EstadoVazio(
                      mensagem: ref.read(filtroDeOsProvider).vazio
                          ? 'Nenhuma OS por aqui.'
                          : 'Nenhuma OS encontrada.',
                      icone: Icons.assignment_outlined,
                    );
                  }
                  return ListaPaginadaView<OrdemServico>(
                    dados: dados,
                    aoCarregarMais: ref
                        .read(osListaProvider.notifier)
                        .carregarMais,
                    aoAtualizar: () => ref.refresh(osListaProvider.future),
                    itemBuilder: (context, os) => CartaoDeLista(
                      aoTocar: () => context.go(AppRoutes.os(os.id)),
                      titulo: 'OS ${os.numero} · ${os.placa}',
                      apoio: '${os.clienteNome} · ${os.marca} ${os.modelo}',
                      fim: ChipDeEstado(os.status.rotulo),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
