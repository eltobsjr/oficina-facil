import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/formatacao/dinheiro.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/validacao/validadores.dart';
import '../../../../core/widgets/botao_com_progresso.dart';
import '../../../../core/widgets/campo_dinheiro.dart';
import '../../../../core/widgets/campo_rotulado.dart';
import '../../../../core/widgets/carregador_de_formulario.dart';
import '../../../../core/widgets/chips.dart';
import '../../../../core/widgets/confirmar_dialog.dart';
import '../../../../core/widgets/corpo_de_formulario.dart';
import '../../../../core/widgets/estado_de_formulario.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../domain/entities/servico.dart';
import '../providers/servicos_providers.dart';

/// T09: cadastrar (sem `servicoId`) ou editar um serviço. Só o gerente chega aqui.
class ServicoFormPage extends ConsumerWidget {
  const ServicoFormPage({super.key, this.servicoId});

  final String? servicoId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final id = servicoId;
    if (id == null) return const _Formulario();

    return CarregadorDeFormulario<Servico>(
      dados: ref.watch(servicoDetalheProvider(id)),
      titulo: 'Editar serviço',
      aoVoltar: () => context.go(AppRoutes.servicos),
      rotuloVoltar: 'Voltar para serviços',
      aoTentarDeNovo: () => ref.invalidate(servicoDetalheProvider(id)),
      construir: (servico) => _Formulario(key: ValueKey(id), servico: servico),
    );
  }
}

class _Formulario extends ConsumerStatefulWidget {
  const _Formulario({super.key, this.servico});

  final Servico? servico;

  @override
  ConsumerState<_Formulario> createState() => _FormularioState();
}

class _FormularioState extends ConsumerState<_Formulario>
    with EstadoDeFormulario<_Formulario> {
  final _chave = GlobalKey<FormState>();
  late final _codigo = TextEditingController(
    text: widget.servico?.codigo ?? '',
  );
  late final _descricao = TextEditingController(
    text: widget.servico?.descricao ?? '',
  );
  late final _valor = TextEditingController(
    text: widget.servico == null
        ? ''
        : formatarCentavos(widget.servico!.valorCentavos),
  );
  late final _tempo = TextEditingController(
    text: widget.servico?.tempoEstimadoMin.toString() ?? '',
  );
  Servico? _duplicado;

  bool get _editando => widget.servico != null;

  @override
  void dispose() {
    _codigo.dispose();
    _descricao.dispose();
    _valor.dispose();
    _tempo.dispose();
    super.dispose();
  }

  @override
  void limparErros() => _duplicado = null;

  @override
  bool tratarErro(Object erro) {
    if (erro is! CodigoDeServicoDuplicadoException) return false;
    _duplicado = erro.existente;
    return true;
  }

  void _atualizarListas() {
    ref.invalidate(servicosListaProvider);
    final id = widget.servico?.id;
    if (id != null) ref.invalidate(servicoDetalheProvider(id));
  }

  Future<void> _salvar() async {
    if (!_chave.currentState!.validate()) return;
    final repo = ref.read(servicosRepositoryProvider);
    final dados = DadosDoServico(
      codigo: _codigo.text.trim(),
      descricao: _descricao.text.trim(),
      valorCentavos: centavosDoTexto(_valor.text)!,
      tempoEstimadoMin: int.parse(_tempo.text.trim()),
    );
    final ok = await executar(() async {
      if (_editando) {
        await repo.alterar(widget.servico!.id, dados);
      } else {
        await repo.criar(dados);
      }
    });
    if (!ok || !mounted) return;
    _atualizarListas();
    mostrar(_editando ? 'Serviço atualizado.' : 'Serviço cadastrado.');
    context.go(AppRoutes.servicos);
  }

  Future<void> _inativar() async {
    final servico = widget.servico!;
    final confirmado = await confirmar(
      context,
      titulo: 'Inativar serviço',
      mensagem:
          '${servico.descricao} deixa de aparecer em orçamentos novos. Os orçamentos já montados não mudam.',
      rotuloConfirmar: 'Inativar',
      destrutivo: true,
    );
    if (!confirmado || !mounted) return;
    final repo = ref.read(servicosRepositoryProvider);
    final ok = await executar(() async {
      await repo.inativar(servico.id);
    });
    if (!ok || !mounted) return;
    _atualizarListas();
    mostrar('Serviço inativado.');
  }

  @override
  Widget build(BuildContext context) {
    final servico = widget.servico;
    final duplicado = _duplicado;

    return TelaComSubBarra(
      titulo: _editando ? 'Editar serviço' : 'Novo serviço',
      aoVoltar: () => context.go(AppRoutes.servicos),
      rotuloVoltar: 'Voltar para serviços',
      filho: CorpoDeFormulario(
        chave: _chave,
        campos: [
          if (servico != null && !servico.ativo)
            const Align(
              alignment: Alignment.centerLeft,
              child: ChipDeEstado('Inativo'),
            ),
          CampoRotulado(
            rotulo: 'Código',
            child: TextFormField(
              controller: _codigo,
              enabled: !salvando,
              textInputAction: TextInputAction.next,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              onChanged: (_) {
                if (_duplicado != null) setState(() => _duplicado = null);
              },
              decoration: InputDecoration(
                errorText: duplicado == null
                    ? null
                    : 'Este código já está em uso por ${duplicado.descricao}.',
              ),
              validator: Validadores.obrigatorio('Informe o código'),
            ),
          ),
          CampoRotulado(
            rotulo: 'Descrição',
            child: TextFormField(
              controller: _descricao,
              enabled: !salvando,
              textCapitalization: TextCapitalization.sentences,
              textInputAction: TextInputAction.next,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              validator: Validadores.textoMinimo(2, 'Informe a descrição'),
            ),
          ),
          CampoDinheiro(
            rotulo: 'Valor da mão de obra',
            controller: _valor,
            enabled: !salvando,
          ),
          CampoRotulado(
            rotulo: 'Tempo estimado (minutos)',
            child: TextFormField(
              controller: _tempo,
              enabled: !salvando,
              keyboardType: TextInputType.number,
              textInputAction: TextInputAction.done,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              validator: Validadores.inteiroEntre(
                vazio: 'Informe o tempo estimado',
                invalido: 'Informe um número de minutos maior que zero',
                minimo: 1,
                maximo: 100000,
              ),
            ),
          ),
        ],
        erroGeral: erroGeral,
        botaoSalvar: BotaoComProgresso(
          rotulo: 'Salvar',
          carregando: salvando,
          aoPressionar: _salvar,
        ),
        acoes: [
          if (servico != null && servico.ativo)
            OutlinedButton(
              style: AppTheme.estiloDestrutivo,
              onPressed: salvando ? null : _inativar,
              child: const Text('Inativar serviço'),
            ),
        ],
      ),
    );
  }
}
