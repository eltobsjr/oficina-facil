import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/formatacao/dinheiro.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/widgets/botao_com_progresso.dart';
import '../../../../core/widgets/campo_rotulado.dart';
import '../../../../core/widgets/carregador_de_formulario.dart';
import '../../../../core/widgets/confirmar_dialog.dart';
import '../../../../core/widgets/corpo_de_formulario.dart';
import '../../../../core/widgets/estado_de_formulario.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../domain/entities/ordem_servico.dart';
import '../../domain/entities/resposta_do_cliente.dart';
import '../providers/os_providers.dart';

/// T19: o atendente registra se o cliente aprovou ou recusou.
class AprovacaoPage extends ConsumerWidget {
  const AprovacaoPage({super.key, required this.osId});

  final String osId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return CarregadorDeFormulario<OrdemServico>(
      dados: ref.watch(osDetalheProvider(osId)),
      titulo: 'Resposta do cliente',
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
  final _motivo = TextEditingController();
  var _contato = FormaDeContato.balcao;

  @override
  void dispose() {
    _motivo.dispose();
    super.dispose();
  }

  int get _total =>
      (widget.os.complementoPendente?.orcamento ?? widget.os.orcamento)
          ?.totalCentavos ??
      0;

  Future<void> _responder({required bool aprovada}) async {
    final motivo = _motivo.text.trim();
    final complemento = widget.os.complementoPendente;
    final total = _total;
    if (!aprovada) {
      if (motivo.isEmpty) {
        setState(() => erroGeral = 'Informe o motivo da recusa.');
        return;
      }
      final certeza = await confirmar(
        context,
        titulo: 'Registrar recusa?',
        mensagem: complemento == null
            ? 'A OS será cancelada.'
            : 'Só o complemento será descartado; a OS segue em execução.',
        rotuloConfirmar: 'Registrar recusa',
        destrutivo: true,
      );
      if (!certeza || !mounted) return;
    }
    final repo = ref.read(osRepositoryProvider);
    final id = widget.os.id;
    final resposta = RespostaDoCliente(
      aprovada: aprovada,
      contato: _contato,
      totalCentavos: total,
      motivo: aprovada ? null : motivo,
    );
    final ok = await executar(() async {
      if (complemento == null) {
        await repo.responderOrcamento(id, resposta);
      } else {
        await repo.responderComplemento(id, complemento.id, resposta);
      }
    });
    if (!mounted) return;
    ref.invalidate(osDetalheProvider(id));
    if (!ok) return;
    ref.invalidate(osListaProvider);
    mostrar(aprovada ? 'Aprovação registrada.' : 'Recusa registrada.');
    context.go(AppRoutes.os(id));
  }

  @override
  Widget build(BuildContext context) {
    final os = widget.os;
    final complemento = os.complementoPendente;
    final total = _total;
    return TelaComSubBarra(
      titulo: 'Resposta da OS ${os.numero}',
      aoVoltar: () => context.go(AppRoutes.os(os.id)),
      rotuloVoltar: 'Voltar para a OS',
      filho: CorpoDeFormulario(
        chave: _chave,
        campos: [
          Text(
            complemento == null
                ? 'Total: ${formatarReais(total)}'
                : 'Total do complemento: ${formatarReais(total)}',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          CampoRotulado(
            rotulo: 'Forma de contato',
            child: SegmentedButton<FormaDeContato>(
              segments: const [
                ButtonSegment(
                  value: FormaDeContato.balcao,
                  label: Text('Balcão'),
                ),
                ButtonSegment(
                  value: FormaDeContato.telefone,
                  label: Text('Telefone'),
                ),
              ],
              selected: {_contato},
              onSelectionChanged: salvando
                  ? null
                  : (s) => setState(() => _contato = s.single),
            ),
          ),
          CampoRotulado(
            rotulo: 'Motivo (só na recusa)',
            child: TextFormField(
              controller: _motivo,
              enabled: !salvando,
              maxLength: 500,
              minLines: 2,
              maxLines: 4,
              textCapitalization: TextCapitalization.sentences,
            ),
          ),
        ],
        erroGeral: erroGeral,
        botaoSalvar: BotaoComProgresso(
          rotulo: 'Cliente aprovou',
          carregando: salvando,
          aoPressionar: () => _responder(aprovada: true),
        ),
        acoes: [
          OutlinedButton(
            onPressed: salvando ? null : () => _responder(aprovada: false),
            child: const Text('Cliente recusou'),
          ),
        ],
      ),
    );
  }
}
