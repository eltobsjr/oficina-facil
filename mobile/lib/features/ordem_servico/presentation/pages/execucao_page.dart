import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/formatacao/data_hora.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/widgets/botao_com_progresso.dart';
import '../../../../core/widgets/campo_rotulado.dart';
import '../../../../core/widgets/carregador_de_formulario.dart';
import '../../../../core/widgets/confirmar_dialog.dart';
import '../../../../core/widgets/corpo_de_formulario.dart';
import '../../../../core/widgets/estado_de_formulario.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../domain/entities/orcamento.dart';
import '../../domain/entities/ordem_servico.dart';
import '../../domain/entities/status_ordem_servico.dart';
import '../providers/os_providers.dart';
import '../widgets/itens_editaveis.dart';
import '../widgets/pecas_da_execucao.dart';
import '../widgets/situacao_do_complemento_rotulo.dart';

/// T20: o mecânico inicia o serviço, anota o andamento e pede orçamento complementar.
class ExecucaoPage extends ConsumerWidget {
  const ExecucaoPage({super.key, required this.osId});

  final String osId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return CarregadorDeFormulario<OrdemServico>(
      dados: ref.watch(osDetalheProvider(osId)),
      titulo: 'Execução',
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
  final _observacao = TextEditingController();
  final _achado = TextEditingController();
  var _itens = <ItemDoOrcamento>[];

  @override
  void dispose() {
    _observacao.dispose();
    _achado.dispose();
    super.dispose();
  }

  /// Executa [acao], recarrega a OS e avisa com [mensagem].
  Future<bool> _fazer(Future<void> Function() acao, String mensagem) async {
    final ok = await executar(acao);
    if (!mounted) return false;
    ref.invalidate(osDetalheProvider(widget.os.id));
    if (!ok) return false;
    ref.invalidate(osListaProvider);
    mostrar(mensagem);
    return true;
  }

  Future<void> _concluir() async {
    final os = widget.os;
    final faltam = [
      for (final p in os.pecasAprovadas)
        if (p.disponivel > 0) '${p.disponivel} × ${p.descricao}',
    ];
    final certeza = await confirmar(
      context,
      titulo: 'Concluir o serviço?',
      mensagem: faltam.isEmpty
          ? 'O atendente será avisado de que o veículo está pronto.'
          : 'Há peças aprovadas sem lançamento: ${faltam.join(', ')}.',
      rotuloConfirmar: 'Concluir',
    );
    if (!certeza || !mounted) return;
    final repo = ref.read(osRepositoryProvider);
    final ok = await _fazer(
      () async => repo.concluir(os.id),
      'Serviço concluído.',
    );
    // Depois de concluída, a OS sai da fila do mecânico.
    if (ok && mounted) context.go(AppRoutes.ordens);
  }

  Future<void> _anotar() async {
    final texto = _observacao.text.trim();
    if (texto.isEmpty) {
      setState(() => erroGeral = 'Escreva a observação.');
      return;
    }
    final repo = ref.read(osRepositoryProvider);
    final ok = await _fazer(
      () async => repo.anotar(widget.os.id, texto),
      'Observação anotada.',
    );
    if (ok && mounted) _observacao.clear();
  }

  Future<void> _pedirComplemento() async {
    final texto = _achado.text.trim();
    if (texto.isEmpty || _itens.isEmpty) {
      setState(
        () => erroGeral = 'Descreva o que achou e inclua ao menos um item.',
      );
      return;
    }
    final repo = ref.read(osRepositoryProvider);
    final ok = await _fazer(
      () async => repo.pedirComplemento(widget.os.id, texto, _itens),
      'Pedido enviado ao atendente.',
    );
    if (ok && mounted) {
      _achado.clear();
      setState(() => _itens = []);
    }
  }

  @override
  Widget build(BuildContext context) {
    final os = widget.os;
    final textos = Theme.of(context).textTheme;
    final aIniciar = os.status == StatusOrdemServico.aprovada;
    final emExecucao = os.status == StatusOrdemServico.emExecucao;

    return TelaComSubBarra(
      titulo: 'Execução da OS ${os.numero}',
      aoVoltar: () => context.go(AppRoutes.os(os.id)),
      rotuloVoltar: 'Voltar para a OS',
      filho: CorpoDeFormulario(
        chave: _chave,
        campos: [
          for (final o in os.observacoes)
            Text(
              '${formatarDataHora(o.criadoEm)} · ${o.autorNome}\n${o.texto}',
            ),
          for (final c in os.complementos)
            Text(
              'Complemento ${c.numero}: ${c.situacao.rotulo}\n${c.pedido}',
              style: textos.titleSmall,
            ),
          if (emExecucao)
            PecasDaExecucao(
              aprovadas: os.pecasAprovadas,
              usadas: os.pecasUsadas,
              enabled: !salvando,
              aoLancar: (peca, quantidade) {
                final repo = ref.read(osRepositoryProvider);
                _fazer(
                  () async => repo.lancarPeca(os.id, peca.pecaId, quantidade),
                  'Peça lançada.',
                );
              },
              aoRemover: (usada) {
                final repo = ref.read(osRepositoryProvider);
                _fazer(
                  () async => repo.estornarPeca(os.id, usada.id),
                  'Lançamento removido.',
                );
              },
            ),
          if (emExecucao) ...[
            CampoRotulado(
              rotulo: 'Observação do andamento',
              child: TextFormField(
                controller: _observacao,
                enabled: !salvando,
                maxLength: 2000,
                minLines: 2,
                maxLines: 4,
                textCapitalization: TextCapitalization.sentences,
              ),
            ),
            OutlinedButton(
              onPressed: salvando ? null : _anotar,
              child: const Text('Anotar'),
            ),
          ],
          if (emExecucao && os.complementoPendente == null) ...[
            Text('Achou um serviço extra?', style: textos.titleMedium),
            CampoRotulado(
              rotulo: 'O que foi encontrado',
              child: TextFormField(
                controller: _achado,
                enabled: !salvando,
                maxLength: 2000,
                minLines: 2,
                maxLines: 4,
                textCapitalization: TextCapitalization.sentences,
              ),
            ),
            ItensEditaveis(
              itens: _itens,
              enabled: !salvando,
              aoMudar: (itens) => setState(() => _itens = itens),
            ),
            OutlinedButton(
              onPressed: salvando ? null : _pedirComplemento,
              child: const Text('Pedir orçamento complementar'),
            ),
          ],
        ],
        erroGeral: erroGeral,
        acoes: [
          if (emExecucao)
            FilledButton(
              onPressed: salvando ? null : _concluir,
              child: const Text('Concluir serviço'),
            ),
        ],
        botaoSalvar: aIniciar
            ? BotaoComProgresso(
                rotulo: 'Iniciar serviço',
                carregando: salvando,
                aoPressionar: () {
                  final repo = ref.read(osRepositoryProvider);
                  _fazer(
                    () async => repo.iniciarExecucao(os.id),
                    'Serviço iniciado.',
                  );
                },
              )
            : OutlinedButton(
                onPressed: () => context.go(AppRoutes.os(os.id)),
                child: const Text('Voltar para a OS'),
              ),
      ),
    );
  }
}
