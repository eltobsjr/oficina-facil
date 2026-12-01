import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/erro/mensagem_de_erro.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/widgets/campo_de_busca.dart';
import '../../../../core/widgets/chips.dart';
import '../../../../core/widgets/estados.dart';
import '../../../../core/widgets/largura_maxima.dart';
import '../../../../core/widgets/lista_paginada_view.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../domain/entities/peca.dart';
import '../providers/pecas_providers.dart';
import '../widgets/peca_tile.dart';

/// T10: lista de peças com busca, alerta de estoque baixo e rolagem infinita. Só o almoxarife.
class PecasPage extends ConsumerWidget {
  const PecasPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final busca = ref.watch(buscaPecasProvider);
    final somenteAbaixo = ref.watch(somenteAbaixoDoMinimoProvider);
    final lista = ref.watch(pecasListaProvider);

    return TelaComSubBarra(
      titulo: 'Peças',
      rotuloAcao: 'Nova peça',
      aoAcionar: () => context.go(AppRoutes.pecaNova),
      filho: LarguraMaxima(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
              child: CampoDeBuscaComEspera(
                textoInicial: ref.read(buscaPecasProvider),
                aoBuscar: ref.read(buscaPecasProvider.notifier).definir,
                dica: 'Buscar por código ou descrição',
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
              child: Align(
                alignment: Alignment.centerLeft,
                child: ChipDeFiltro(
                  rotulo: 'Estoque baixo',
                  selecionado: somenteAbaixo,
                  aoSelecionar: ref
                      .read(somenteAbaixoDoMinimoProvider.notifier)
                      .definir,
                ),
              ),
            ),
            Expanded(
              child: lista.when(
                loading: () => const Carregando(),
                error: (erro, _) => EstadoErro(
                  mensagem: mensagemDeErro(erro),
                  aoTentarDeNovo: () => ref.invalidate(pecasListaProvider),
                ),
                data: (dados) {
                  if (dados.itens.isEmpty) {
                    return EstadoVazio(
                      mensagem: somenteAbaixo
                          ? 'Nenhuma peça abaixo do estoque mínimo.'
                          : busca.trim().isEmpty
                          ? 'Nenhuma peça cadastrada ainda.'
                          : 'Nenhuma peça encontrada para essa busca.',
                      icone: Icons.inventory_2_outlined,
                      rotuloAcao: busca.trim().isEmpty || somenteAbaixo
                          ? null
                          : 'Cadastrar peça',
                      aoAcionar: () => context.go(AppRoutes.pecaNova),
                    );
                  }
                  return ListaPaginadaView<Peca>(
                    dados: dados,
                    aoCarregarMais: ref
                        .read(pecasListaProvider.notifier)
                        .carregarMais,
                    aoAtualizar: () => ref.refresh(pecasListaProvider.future),
                    itemBuilder: (context, peca) => PecaTile(
                      peca: peca,
                      aoTocar: () => context.go(AppRoutes.peca(peca.id)),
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
