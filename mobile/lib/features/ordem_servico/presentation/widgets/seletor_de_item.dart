import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/erro/mensagem_de_erro.dart';
import '../../../../core/formatacao/dinheiro.dart';
import '../../../../core/widgets/campo_de_busca.dart';
import '../../../../core/widgets/cartao_de_lista.dart';
import '../../../../core/widgets/estados.dart';
import '../../../pecas/presentation/providers/pecas_providers.dart';
import '../../../servicos/presentation/providers/servicos_providers.dart';
import '../../domain/entities/orcamento.dart';

/// Item do catálogo que o atendente pode pôr no orçamento. [saldo] só existe para peça.
typedef OpcaoDeItem = ({ItemDoOrcamento item, int? saldo});

final _opcoesProvider = FutureProvider.autoDispose
    .family<List<OpcaoDeItem>, (TipoDeItem, String)>((ref, chave) async {
      final (tipo, busca) = chave;
      if (tipo == TipoDeItem.servico) {
        final pagina = await ref
            .read(servicosRepositoryProvider)
            .listar(busca, pagina: 1);
        return [
          for (final s in pagina.itens.where((s) => s.ativo))
            (
              item: ItemDoOrcamento(
                tipo: tipo,
                id: s.id,
                descricao: s.descricao,
                quantidade: 1,
                valorUnitarioCentavos: s.valorCentavos,
              ),
              saldo: null,
            ),
        ];
      }
      final pagina = await ref
          .read(pecasRepositoryProvider)
          .listar(busca, pagina: 1);
      return [
        for (final p in pagina.itens.where((p) => p.ativo))
          (
            item: ItemDoOrcamento(
              tipo: tipo,
              id: p.id,
              descricao: p.descricao,
              quantidade: 1,
              valorUnitarioCentavos: p.precoCentavos,
            ),
            saldo: p.saldo,
          ),
      ];
    }, retry: (_, _) => null);

/// Busca um serviço ou uma peça ativa e devolve a escolhida.
class SeletorDeItem extends ConsumerStatefulWidget {
  const SeletorDeItem({
    super.key,
    required this.tipo,
    required this.aoSelecionar,
  });

  final TipoDeItem tipo;
  final ValueChanged<OpcaoDeItem> aoSelecionar;

  @override
  ConsumerState<SeletorDeItem> createState() => _SeletorDeItemState();
}

class _SeletorDeItemState extends ConsumerState<SeletorDeItem> {
  var _texto = '';

  @override
  Widget build(BuildContext context) {
    final chave = (widget.tipo, _texto);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        CampoDeBuscaComEspera(
          autofocus: true,
          aoBuscar: (texto) => setState(() => _texto = texto.trim()),
          dica: 'Buscar por código ou descrição',
        ),
        const SizedBox(height: 12),
        Flexible(
          child: SizedBox(
            height: 320,
            child: ref
                .watch(_opcoesProvider(chave))
                .when(
                  loading: () => const Carregando(),
                  error: (erro, _) => EstadoErro(
                    mensagem: mensagemDeErro(erro),
                    aoTentarDeNovo: () =>
                        ref.invalidate(_opcoesProvider(chave)),
                  ),
                  data: (opcoes) => opcoes.isEmpty
                      ? const EstadoVazio(mensagem: 'Nada encontrado.')
                      : ListView.separated(
                          itemCount: opcoes.length,
                          separatorBuilder: (_, _) =>
                              const SizedBox(height: 12),
                          itemBuilder: (context, indice) {
                            final opcao = opcoes[indice];
                            final saldo = opcao.saldo;
                            return CartaoDeLista(
                              aoTocar: () => widget.aoSelecionar(opcao),
                              titulo: opcao.item.descricao,
                              apoio: [
                                formatarReais(opcao.item.valorUnitarioCentavos),
                                if (saldo != null) 'saldo $saldo',
                              ].join(' · '),
                            );
                          },
                        ),
                ),
          ),
        ),
      ],
    );
  }
}
