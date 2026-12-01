import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/erro/mensagem_de_erro.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/widgets/campo_de_busca.dart';
import '../../../../core/widgets/estados.dart';
import '../../../../core/widgets/largura_maxima.dart';
import '../../../../core/widgets/lista_paginada_view.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../domain/entities/servico.dart';
import '../providers/servicos_providers.dart';
import '../widgets/servico_tile.dart';

/// T08: lista de serviços, com busca por código ou descrição e rolagem infinita. Só o gerente.
class ServicosPage extends ConsumerWidget {
  const ServicosPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final busca = ref.watch(buscaServicosProvider);
    final lista = ref.watch(servicosListaProvider);

    return TelaComSubBarra(
      titulo: 'Serviços',
      rotuloAcao: 'Novo serviço',
      aoAcionar: () => context.go(AppRoutes.servicoNovo),
      filho: LarguraMaxima(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
              child: CampoDeBuscaComEspera(
                textoInicial: ref.read(buscaServicosProvider),
                aoBuscar: ref.read(buscaServicosProvider.notifier).definir,
                dica: 'Buscar por código ou descrição',
              ),
            ),
            Expanded(
              child: lista.when(
                loading: () => const Carregando(),
                error: (erro, _) => EstadoErro(
                  mensagem: mensagemDeErro(erro),
                  aoTentarDeNovo: () => ref.invalidate(servicosListaProvider),
                ),
                data: (dados) {
                  if (dados.itens.isEmpty) {
                    return EstadoVazio(
                      mensagem: busca.trim().isEmpty
                          ? 'Nenhum serviço cadastrado ainda.'
                          : 'Nenhum serviço encontrado para essa busca.',
                      icone: Icons.build_outlined,
                    );
                  }
                  return ListaPaginadaView<Servico>(
                    dados: dados,
                    aoCarregarMais: ref
                        .read(servicosListaProvider.notifier)
                        .carregarMais,
                    aoAtualizar: () =>
                        ref.refresh(servicosListaProvider.future),
                    itemBuilder: (context, servico) => ServicoTile(
                      servico: servico,
                      aoTocar: () => context.go(AppRoutes.servico(servico.id)),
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
