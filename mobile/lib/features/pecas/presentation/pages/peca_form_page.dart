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
import '../../domain/entities/peca.dart';
import '../providers/pecas_providers.dart';

/// T11: cadastrar (sem `pecaId`) ou editar uma peça. O saldo aparece, mas não se edita: ele só
/// muda por entrada no estoque. Só o almoxarife chega aqui.
class PecaFormPage extends ConsumerWidget {
  const PecaFormPage({super.key, this.pecaId});

  final String? pecaId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final id = pecaId;
    if (id == null) return const _Formulario();

    return CarregadorDeFormulario<Peca>(
      dados: ref.watch(pecaDetalheProvider(id)),
      titulo: 'Editar peça',
      aoVoltar: () => context.go(AppRoutes.pecas),
      rotuloVoltar: 'Voltar para peças',
      aoTentarDeNovo: () => ref.invalidate(pecaDetalheProvider(id)),
      construir: (peca) => _Formulario(key: ValueKey(id), peca: peca),
    );
  }
}

class _Formulario extends ConsumerStatefulWidget {
  const _Formulario({super.key, this.peca});

  final Peca? peca;

  @override
  ConsumerState<_Formulario> createState() => _FormularioState();
}

class _FormularioState extends ConsumerState<_Formulario>
    with EstadoDeFormulario<_Formulario> {
  final _chave = GlobalKey<FormState>();
  late final _codigo = TextEditingController(text: widget.peca?.codigo ?? '');
  late final _descricao = TextEditingController(
    text: widget.peca?.descricao ?? '',
  );
  late final _preco = TextEditingController(
    text: widget.peca == null
        ? ''
        : formatarCentavos(widget.peca!.precoCentavos),
  );
  late final _minimo = TextEditingController(
    text: widget.peca?.estoqueMinimo.toString() ?? '',
  );
  Peca? _duplicada;

  bool get _editando => widget.peca != null;

  @override
  void dispose() {
    _codigo.dispose();
    _descricao.dispose();
    _preco.dispose();
    _minimo.dispose();
    super.dispose();
  }

  @override
  void limparErros() => _duplicada = null;

  @override
  bool tratarErro(Object erro) {
    if (erro is! CodigoDePecaDuplicadoException) return false;
    _duplicada = erro.existente;
    return true;
  }

  void _atualizarListas() {
    ref.invalidate(pecasListaProvider);
    final id = widget.peca?.id;
    if (id != null) ref.invalidate(pecaDetalheProvider(id));
  }

  Future<void> _salvar() async {
    if (!_chave.currentState!.validate()) return;
    final repo = ref.read(pecasRepositoryProvider);
    final dados = DadosDaPeca(
      codigo: _codigo.text.trim(),
      descricao: _descricao.text.trim(),
      precoCentavos: centavosDoTexto(_preco.text)!,
      estoqueMinimo: int.parse(_minimo.text.trim()),
    );
    final ok = await executar(() async {
      if (_editando) {
        await repo.alterar(widget.peca!.id, dados);
      } else {
        await repo.criar(dados);
      }
    });
    if (!ok || !mounted) return;
    _atualizarListas();
    mostrar(_editando ? 'Peça atualizada.' : 'Peça cadastrada.');
    context.go(AppRoutes.pecas);
  }

  Future<void> _inativar() async {
    final peca = widget.peca!;
    final confirmado = await confirmar(
      context,
      titulo: 'Inativar peça',
      mensagem:
          '${peca.descricao} deixa de aparecer para atendente e mecânico. O saldo e o histórico são mantidos.',
      rotuloConfirmar: 'Inativar',
      destrutivo: true,
    );
    if (!confirmado || !mounted) return;
    final repo = ref.read(pecasRepositoryProvider);
    final ok = await executar(() async {
      await repo.inativar(peca.id);
    });
    if (!ok || !mounted) return;
    _atualizarListas();
    mostrar('Peça inativada.');
  }

  @override
  Widget build(BuildContext context) {
    final peca = widget.peca;
    final duplicada = _duplicada;

    return TelaComSubBarra(
      titulo: _editando ? 'Editar peça' : 'Nova peça',
      aoVoltar: () => context.go(AppRoutes.pecas),
      rotuloVoltar: 'Voltar para peças',
      filho: CorpoDeFormulario(
        chave: _chave,
        campos: [
          if (peca != null) ...[
            Wrap(
              spacing: 12,
              runSpacing: 8,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                Text(
                  'Saldo em estoque: ${peca.saldo}',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                if (!peca.ativo)
                  const ChipDeEstado('Inativa')
                else if (peca.abaixoDoMinimo)
                  const ChipDeEstado('Estoque baixo'),
              ],
            ),
          ],
          CampoRotulado(
            rotulo: 'Código',
            child: TextFormField(
              controller: _codigo,
              enabled: !salvando,
              textInputAction: TextInputAction.next,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              onChanged: (_) {
                if (_duplicada != null) setState(() => _duplicada = null);
              },
              decoration: InputDecoration(
                errorText: duplicada == null
                    ? null
                    : 'Este código já está em uso por ${duplicada.descricao}.',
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
            rotulo: 'Preço de venda',
            controller: _preco,
            enabled: !salvando,
          ),
          CampoRotulado(
            rotulo: 'Estoque mínimo',
            child: TextFormField(
              controller: _minimo,
              enabled: !salvando,
              keyboardType: TextInputType.number,
              textInputAction: TextInputAction.done,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              validator: Validadores.inteiroEntre(
                vazio: 'Informe o estoque mínimo',
                invalido: 'Informe um número inteiro, zero ou maior',
                minimo: 0,
                maximo: 1000000,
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
          if (peca != null && peca.ativo) ...[
            OutlinedButton(
              onPressed: salvando
                  ? null
                  : () => context.go(AppRoutes.entradaDaPeca(peca.id)),
              child: const Text('Dar entrada no estoque'),
            ),
            OutlinedButton(
              style: AppTheme.estiloDestrutivo,
              onPressed: salvando ? null : _inativar,
              child: const Text('Inativar peça'),
            ),
          ],
        ],
      ),
    );
  }
}
