import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/router/redirecionamento.dart';
import '../../../../core/validacao/validadores.dart';
import '../../../../core/widgets/botao_com_progresso.dart';
import '../../../../core/widgets/campo_rotulado.dart';
import '../../../../core/widgets/carregador_de_formulario.dart';
import '../../../../core/widgets/corpo_de_formulario.dart';
import '../../../../core/widgets/estado_de_formulario.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../domain/entities/ordem_servico.dart';
import '../providers/os_providers.dart';
import '../widgets/itens_editaveis.dart';

/// T16: o mecânico registra o diagnóstico ou guarda o rascunho.
class DiagnosticoPage extends ConsumerWidget {
  const DiagnosticoPage({super.key, required this.osId});

  final String osId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return CarregadorDeFormulario<OrdemServico>(
      dados: ref.watch(osDetalheProvider(osId)),
      titulo: 'Diagnóstico',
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
  late final _texto = TextEditingController(text: widget.os.diagnostico ?? '');

  late var _itens = [...widget.os.itensDoDiagnostico];

  @override
  void dispose() {
    _texto.dispose();
    super.dispose();
  }

  Future<void> _gravar({required bool rascunho}) async {
    if (!_chave.currentState!.validate()) return;
    final repo = ref.read(osRepositoryProvider);
    final id = widget.os.id;
    final ok = await executar(() async {
      await repo.diagnosticar(
        id,
        _texto.text.trim(),
        itens: _itens,
        rascunho: rascunho,
      );
    });
    if (!ok || !mounted) return;
    ref.invalidate(osDetalheProvider(id));
    ref.invalidate(osListaProvider);
    mostrar(rascunho ? 'Rascunho guardado.' : 'Diagnóstico registrado.');
    // Depois de diagnosticada, a OS sai da fila do mecânico.
    if (!rascunho) context.go(AppRoutes.ordens);
  }

  @override
  Widget build(BuildContext context) {
    final os = widget.os;
    return TelaComSubBarra(
      titulo: 'Diagnóstico da OS ${os.numero}',
      aoVoltar: () => context.go(AppRoutes.os(os.id)),
      rotuloVoltar: 'Voltar para a OS',
      filho: CorpoDeFormulario(
        chave: _chave,
        campos: [
          Text('Queixa: ${os.queixa ?? ''}'),
          CampoRotulado(
            rotulo: 'Diagnóstico',
            child: TextFormField(
              controller: _texto,
              enabled: !salvando,
              minLines: 5,
              maxLines: 10,
              maxLength: 4000,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(
                hintText: 'Descreva o defeito encontrado',
              ),
              validator: Validadores.obrigatorio('Descreva o diagnóstico'),
            ),
          ),
          const Text('Serviços e peças necessários (opcional)'),
          ItensEditaveis(
            itens: _itens,
            enabled: !salvando,
            aoMudar: (itens) => setState(() => _itens = itens),
          ),
        ],
        erroGeral: erroGeral,
        botaoSalvar: BotaoComProgresso(
          rotulo: 'Registrar diagnóstico',
          carregando: salvando,
          aoPressionar: () => _gravar(rascunho: false),
        ),
        acoes: [
          OutlinedButton(
            onPressed: salvando ? null : () => _gravar(rascunho: true),
            child: const Text('Salvar rascunho'),
          ),
        ],
      ),
    );
  }
}
