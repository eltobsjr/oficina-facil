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
import '../../../avisos/presentation/providers/avisos_providers.dart';
import '../../domain/entities/execucao.dart';
import '../../domain/entities/orcamento.dart';
import '../../domain/entities/ordem_servico.dart';
import '../providers/os_providers.dart';
import '../widgets/itens_editaveis.dart';

/// T17: o atendente monta o orçamento e o confirma.
class OrcamentoPage extends ConsumerWidget {
  const OrcamentoPage({super.key, required this.osId});

  final String osId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // A decisão do gerente chega como aviso: busca a OS de novo sem sair da tela.
    ref.listen(avisosProvider, (antes, depois) {
      if (avisoQueChegou(antes, depois)?.osId == osId) {
        ref.invalidate(osDetalheProvider(osId));
      }
    });
    return CarregadorDeFormulario<OrdemServico>(
      dados: ref.watch(osDetalheProvider(osId)),
      titulo: 'Orçamento',
      aoVoltar: () => context.go(AppRoutes.os(osId)),
      rotuloVoltar: 'Voltar para a OS',
      aoTentarDeNovo: () => ref.invalidate(osDetalheProvider(osId)),
      // Quando o pedido muda de situação, o formulário recomeça com o que foi gravado.
      construir: (os) {
        final complemento = os.complementoPendente;
        final orcamento = complemento?.orcamento ?? os.orcamento;
        return _Formulario(
          key: ValueKey((complemento?.id, orcamento?.autorizacao?.status)),
          os: os,
        );
      },
    );
  }
}

class _Formulario extends ConsumerStatefulWidget {
  const _Formulario({super.key, required this.os});

  final OrdemServico os;

  @override
  ConsumerState<_Formulario> createState() => _FormularioState();
}

class _FormularioState extends ConsumerState<_Formulario>
    with EstadoDeFormulario<_Formulario> {
  final _chave = GlobalKey<FormState>();

  /// Na execução, a tela edita o complemento pendente; antes, o orçamento principal.
  /// Lidos de `widget.os` a cada vez: o pedido de desconto muda sem a tela fechar.
  Complemento? get _complemento => widget.os.complementoPendente;
  Orcamento? get _salvo => _complemento?.orcamento ?? widget.os.orcamento;
  late var _itens = [...?_salvo?.itens];
  late final _desconto = TextEditingController(
    text: formatarCentavos(_salvo?.descontoCentavos ?? 0),
  );

  Orcamento get _orcamento => Orcamento(
    itens: _itens,
    descontoCentavos: centavosDoTexto(_desconto.text) ?? 0,
  );

  @override
  void dispose() {
    _desconto.dispose();
    super.dispose();
  }

  void _definirItens(List<ItemDoOrcamento> itens) => setState(() {
    erroGeral = null;
    _itens = itens;
  });

  bool _temItens() {
    if (_itens.isNotEmpty) return true;
    setState(() => erroGeral = 'Inclua ao menos um serviço ou peça.');
    return false;
  }

  Future<void> _salvar() async {
    final repo = ref.read(osRepositoryProvider);
    final complemento = _complemento;
    if (complemento == null) {
      await repo.orcar(widget.os.id, _orcamento);
    } else {
      await repo.revisarComplemento(widget.os.id, complemento.id, _orcamento);
    }
  }

  Future<void> _pedirAutorizacao() async {
    if (!_temItens()) return;
    final repo = ref.read(osRepositoryProvider);
    final id = widget.os.id;
    final ok = await executar(() async {
      await _salvar();
      await repo.solicitarDesconto(id, complementoId: _complemento?.id);
    });
    if (!mounted) return;
    // O orçamento pode ter sido salvo mesmo se o pedido falhou.
    ref.invalidate(osDetalheProvider(id));
    if (ok) mostrar('Autorização pedida ao gerente.');
  }

  Future<void> _gravar({required bool confirmar}) async {
    if (!_temItens()) return;
    final repo = ref.read(osRepositoryProvider);
    final id = widget.os.id;
    final complementar = _complemento != null;
    final ok = await executar(() async {
      await _salvar();
      // O complemento não se confirma: segue para a resposta do cliente.
      if (confirmar && !complementar) {
        await repo.confirmarOrcamento(id);
      }
    });
    if (!mounted) return;
    ref.invalidate(osListaProvider);
    // Também no erro: a OS pode ter mudado em outro aparelho.
    ref.invalidate(osDetalheProvider(id));
    if (!ok) return;
    if (confirmar && complementar) {
      context.go(AppRoutes.aprovacao(id));
      return;
    }
    mostrar(confirmar ? 'Orçamento confirmado.' : 'Orçamento salvo.');
    if (confirmar) context.go(AppRoutes.os(id));
  }

  @override
  Widget build(BuildContext context) {
    final textos = Theme.of(context).textTheme;
    final os = widget.os;
    final orcamento = _orcamento;

    return TelaComSubBarra(
      titulo: _complemento == null
          ? 'Orçamento da OS ${os.numero}'
          : 'Complemento da OS ${os.numero}',
      aoVoltar: () => context.go(AppRoutes.os(os.id)),
      rotuloVoltar: 'Voltar para a OS',
      filho: CorpoDeFormulario(
        chave: _chave,
        campos: [
          Text(
            _complemento == null
                ? 'Diagnóstico: ${os.diagnostico ?? ''}'
                : 'Pedido do mecânico: ${_complemento!.pedido}',
          ),
          if (_complemento == null &&
              _itens.isEmpty &&
              os.itensDoDiagnostico.isNotEmpty)
            OutlinedButton(
              onPressed: salvando
                  ? null
                  : () => _definirItens([...os.itensDoDiagnostico]),
              child: const Text('Usar itens do diagnóstico'),
            ),
          ItensEditaveis(
            itens: _itens,
            enabled: !salvando,
            aoMudar: _definirItens,
          ),
          ListenableBuilder(
            listenable: _desconto,
            builder: (context, _) {
              final atual = _orcamento;
              final pedido = _salvo?.autorizacaoPara(atual);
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
                  if (pedido != null)
                    Semantics(
                      liveRegion: true,
                      child: Text(
                        _situacaoDoPedido(pedido),
                        style: textos.titleSmall,
                      ),
                    )
                  else if (atual.exigeAutorizacao)
                    Semantics(
                      liveRegion: true,
                      child: Text(
                        'Desconto acima de 10% exige autorização do gerente.',
                        style: textos.bodySmall,
                      ),
                    ),
                  if (atual.exigeAutorizacao &&
                      (pedido == null ||
                          pedido.status == StatusDaAutorizacao.recusada))
                    OutlinedButton(
                      onPressed: salvando ? null : _pedirAutorizacao,
                      child: const Text('Pedir autorização'),
                    ),
                ],
              );
            },
          ),
        ],
        erroGeral: erroGeral,
        botaoSalvar: BotaoComProgresso(
          rotulo: _complemento == null
              ? 'Confirmar orçamento'
              : 'Salvar e registrar resposta',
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

String _situacaoDoPedido(AutorizacaoDeDesconto pedido) {
  final solicitado = formatarReais(pedido.descontoSolicitadoCentavos);
  return switch (pedido.status) {
    StatusDaAutorizacao.pendente =>
      'Aguardando o gerente decidir o desconto de $solicitado.',
    StatusDaAutorizacao.aprovada =>
      'Desconto de ${formatarReais(pedido.descontoAutorizadoCentavos!)} '
          'aprovado (pedido: $solicitado).',
    StatusDaAutorizacao.recusada =>
      'Desconto de $solicitado recusado. Ajuste o desconto ou siga sem ele.',
  };
}
