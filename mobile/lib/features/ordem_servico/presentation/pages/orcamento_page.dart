import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/formatacao/dinheiro.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/widgets/botao_com_progresso.dart';
import '../../../../core/widgets/campo_dinheiro.dart';
import '../../../../core/widgets/carregador_de_formulario.dart';
import '../../../../core/widgets/corpo_de_formulario.dart';
import '../../../../core/widgets/estado_de_formulario.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../domain/entities/orcamento.dart';
import '../../domain/entities/ordem_servico.dart';
import '../providers/os_providers.dart';
import '../widgets/seletor_de_item.dart';

/// T17: o atendente monta o orçamento e o confirma.
class OrcamentoPage extends ConsumerWidget {
  const OrcamentoPage({super.key, required this.osId});

  final String osId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return CarregadorDeFormulario<OrdemServico>(
      dados: ref.watch(osDetalheProvider(osId)),
      titulo: 'Orçamento',
      aoVoltar: () => context.go(AppRoutes.os(osId)),
      rotuloVoltar: 'Voltar para a OS',
      aoTentarDeNovo: () => ref.invalidate(osDetalheProvider(osId)),
      construir: (os) => _Formulario(os: os),
    );
  }
}

class _Formulario extends ConsumerStatefulWidget {
  const _Formulario({required this.os});

  final OrdemServico os;

  @override
  ConsumerState<_Formulario> createState() => _FormularioState();
}

class _FormularioState extends ConsumerState<_Formulario>
    with EstadoDeFormulario<_Formulario> {
  final _chave = GlobalKey<FormState>();
  late var _itens = [...?widget.os.orcamento?.itens];
  late final _desconto = TextEditingController(
    text: formatarCentavos(widget.os.orcamento?.descontoCentavos ?? 0),
  );

  /// Saldo das peças escolhidas nesta tela, para avisar sem impedir (a peça pode ser comprada).
  final _saldos = <String, int>{};

  Orcamento get _orcamento => Orcamento(
    itens: _itens,
    descontoCentavos: centavosDoTexto(_desconto.text) ?? 0,
  );

  @override
  void dispose() {
    _desconto.dispose();
    super.dispose();
  }

  Future<void> _adicionar(TipoDeItem tipo) async {
    final opcao = await showDialog<OpcaoDeItem>(
      context: context,
      builder: (contexto) => AlertDialog(
        title: Text(
          tipo == TipoDeItem.servico ? 'Adicionar serviço' : 'Adicionar peça',
        ),
        content: SizedBox(
          width: 480,
          child: SeletorDeItem(
            tipo: tipo,
            aoSelecionar: (o) => Navigator.of(contexto).pop(o),
          ),
        ),
        actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
        actions: [
          OutlinedButton(
            onPressed: () => Navigator.of(contexto).pop(),
            child: const Text('Cancelar'),
          ),
        ],
      ),
    );
    if (opcao == null || !mounted) return;
    setState(() {
      erroGeral = null;
      final saldo = opcao.saldo;
      if (saldo != null) _saldos[opcao.item.id] = saldo;
      final i = _itens.indexWhere(
        (x) => x.tipo == opcao.item.tipo && x.id == opcao.item.id,
      );
      if (i < 0) {
        _itens = [..._itens, opcao.item];
      } else {
        _itens[i] = _itens[i].comQuantidade(_itens[i].quantidade + 1);
      }
    });
  }

  void _mudarQuantidade(int indice, int quantidade) => setState(() {
    if (quantidade < 1) {
      _itens = [..._itens]..removeAt(indice);
    } else {
      _itens[indice] = _itens[indice].comQuantidade(quantidade);
    }
  });

  Future<void> _gravar({required bool confirmar}) async {
    if (_itens.isEmpty) {
      setState(() => erroGeral = 'Inclua ao menos um serviço ou peça.');
      return;
    }
    final repo = ref.read(osRepositoryProvider);
    final id = widget.os.id;
    final ok = await executar(() async {
      await repo.orcar(id, _orcamento);
      if (confirmar) await repo.confirmarOrcamento(id);
    });
    if (!mounted) return;
    ref.invalidate(osListaProvider);
    if (!ok) return;
    ref.invalidate(osDetalheProvider(id));
    mostrar(confirmar ? 'Orçamento confirmado.' : 'Orçamento salvo.');
    if (confirmar) context.go(AppRoutes.os(id));
  }

  @override
  Widget build(BuildContext context) {
    final textos = Theme.of(context).textTheme;
    final os = widget.os;
    final orcamento = _orcamento;

    return TelaComSubBarra(
      titulo: 'Orçamento da OS ${os.numero}',
      aoVoltar: () => context.go(AppRoutes.os(os.id)),
      rotuloVoltar: 'Voltar para a OS',
      filho: CorpoDeFormulario(
        chave: _chave,
        campos: [
          Text('Diagnóstico: ${os.diagnostico ?? ''}'),
          for (final (indice, item) in _itens.indexed)
            _LinhaDeItem(
              item: item,
              saldo: _saldos[item.id],
              aoMudar: salvando ? null : (q) => _mudarQuantidade(indice, q),
            ),
          OutlinedButton(
            onPressed: salvando ? null : () => _adicionar(TipoDeItem.servico),
            child: const Text('Adicionar serviço'),
          ),
          OutlinedButton(
            onPressed: salvando ? null : () => _adicionar(TipoDeItem.peca),
            child: const Text('Adicionar peça'),
          ),
          ListenableBuilder(
            listenable: _desconto,
            builder: (context, _) {
              final atual = _orcamento;
              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 8,
                children: [
                  CampoDinheiro(
                    rotulo: 'Desconto',
                    controller: _desconto,
                    enabled: !salvando,
                    permiteZero: true,
                  ),
                  Text('Subtotal: ${formatarReais(atual.subtotalCentavos)}'),
                  Text(
                    'Total: ${formatarReais(atual.totalCentavos)}',
                    style: textos.titleMedium,
                  ),
                  if (atual.exigeAutorizacao)
                    Semantics(
                      liveRegion: true,
                      child: Text(
                        'Desconto acima de 10% exige autorização do gerente.',
                        style: textos.bodySmall,
                      ),
                    ),
                ],
              );
            },
          ),
        ],
        erroGeral: erroGeral,
        botaoSalvar: BotaoComProgresso(
          rotulo: 'Confirmar orçamento',
          carregando: salvando,
          aoPressionar: () => _gravar(confirmar: true),
        ),
        acoes: [
          OutlinedButton(
            onPressed: salvando || orcamento.itens.isEmpty
                ? null
                : () => _gravar(confirmar: false),
            child: const Text('Salvar sem confirmar'),
          ),
        ],
      ),
    );
  }
}

class _LinhaDeItem extends StatelessWidget {
  const _LinhaDeItem({required this.item, this.saldo, this.aoMudar});

  final ItemDoOrcamento item;
  final int? saldo;
  final ValueChanged<int>? aoMudar;

  @override
  Widget build(BuildContext context) {
    final textos = Theme.of(context).textTheme;
    final mudar = aoMudar;
    final emEstoque = saldo;
    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(item.descricao, style: textos.titleSmall),
              Text(
                '${item.quantidade} × '
                '${formatarReais(item.valorUnitarioCentavos)}',
                style: textos.bodySmall,
              ),
              if (emEstoque != null && emEstoque < item.quantidade)
                Text(
                  'Saldo insuficiente ($emEstoque em estoque).',
                  style: textos.bodySmall,
                ),
            ],
          ),
        ),
        IconButton(
          tooltip: 'Diminuir ${item.descricao}',
          onPressed: mudar == null ? null : () => mudar(item.quantidade - 1),
          icon: Icon(
            item.quantidade == 1 ? Icons.delete_outline : Icons.remove,
          ),
        ),
        IconButton(
          tooltip: 'Aumentar ${item.descricao}',
          onPressed: mudar == null ? null : () => mudar(item.quantidade + 1),
          icon: const Icon(Icons.add),
        ),
      ],
    );
  }
}
