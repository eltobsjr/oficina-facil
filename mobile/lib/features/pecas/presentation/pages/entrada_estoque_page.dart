import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/erro/mensagem_de_erro.dart';
import '../../../../core/formatacao/data_hora.dart';
import '../../../../core/formatacao/dinheiro.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/validacao/validadores.dart';
import '../../../../core/widgets/botao_com_progresso.dart';
import '../../../../core/widgets/campo_dinheiro.dart';
import '../../../../core/widgets/campo_rotulado.dart';
import '../../../../core/widgets/carregador_de_formulario.dart';
import '../../../../core/widgets/corpo_de_formulario.dart';
import '../../../../core/widgets/estado_de_formulario.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../domain/entities/movimentacao.dart';
import '../../domain/entities/peca.dart';
import '../providers/pecas_providers.dart';

/// T12: entrada no estoque de uma peça, com o razão das últimas movimentações. Só o almoxarife.
class EntradaEstoquePage extends ConsumerWidget {
  const EntradaEstoquePage({super.key, required this.pecaId});

  final String pecaId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return CarregadorDeFormulario<Peca>(
      dados: ref.watch(pecaDetalheProvider(pecaId)),
      titulo: 'Entrada no estoque',
      aoVoltar: () => context.go(AppRoutes.pecas),
      rotuloVoltar: 'Voltar para peças',
      aoTentarDeNovo: () => ref.invalidate(pecaDetalheProvider(pecaId)),
      construir: (peca) => _Formulario(key: ValueKey(pecaId), peca: peca),
    );
  }
}

class _Formulario extends ConsumerStatefulWidget {
  const _Formulario({super.key, required this.peca});

  final Peca peca;

  @override
  ConsumerState<_Formulario> createState() => _FormularioState();
}

class _FormularioState extends ConsumerState<_Formulario>
    with EstadoDeFormulario<_Formulario> {
  final _chave = GlobalKey<FormState>();
  final _quantidade = TextEditingController();
  final _custo = TextEditingController();
  final _nota = TextEditingController();

  @override
  void dispose() {
    _quantidade.dispose();
    _custo.dispose();
    _nota.dispose();
    super.dispose();
  }

  Future<void> _registrar() async {
    if (!_chave.currentState!.validate()) return;
    final repo = ref.read(pecasRepositoryProvider);
    final dados = DadosDaEntrada(
      quantidade: int.parse(_quantidade.text.trim()),
      custoUnitarioCentavos: centavosDoTexto(_custo.text)!,
      documentoOrigem: _nota.text.trim(),
    );
    final id = widget.peca.id;
    final ok = await executar(() async {
      await repo.registrarEntrada(id, dados);
    });
    if (!ok || !mounted) return;
    ref.invalidate(pecasListaProvider);
    ref.invalidate(pecaDetalheProvider(id));
    ref.invalidate(movimentacoesDaPecaProvider(id));
    _quantidade.clear();
    _custo.clear();
    _nota.clear();
    _chave.currentState?.reset();
    mostrar('Entrada registrada.');
  }

  @override
  Widget build(BuildContext context) {
    final id = widget.peca.id;
    // O saldo vem do servidor e muda a cada entrada: relê a peça depois de registrar.
    final peca = ref.watch(pecaDetalheProvider(id)).value ?? widget.peca;
    final tema = Theme.of(context);
    final razao = ref.watch(movimentacoesDaPecaProvider(id));

    return TelaComSubBarra(
      titulo: 'Entrada no estoque',
      aoVoltar: () => context.go(AppRoutes.pecas),
      rotuloVoltar: 'Voltar para peças',
      filho: CorpoDeFormulario(
        chave: _chave,
        campos: [
          Text(peca.descricao, style: tema.textTheme.titleLarge),
          Text(
            'Código ${peca.codigo} · saldo atual ${peca.saldo}',
            style: tema.textTheme.bodyMedium,
          ),
          CampoRotulado(
            rotulo: 'Quantidade',
            child: TextFormField(
              controller: _quantidade,
              enabled: !salvando,
              keyboardType: TextInputType.number,
              textInputAction: TextInputAction.next,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              validator: Validadores.inteiroEntre(
                vazio: 'Informe a quantidade',
                invalido: 'Informe uma quantidade maior que zero',
                minimo: 1,
                maximo: 1000000,
              ),
            ),
          ),
          CampoDinheiro(
            rotulo: 'Custo unitário',
            controller: _custo,
            enabled: !salvando,
            permiteZero: true,
          ),
          CampoRotulado(
            rotulo: 'Nota de origem',
            child: TextFormField(
              controller: _nota,
              enabled: !salvando,
              textInputAction: TextInputAction.done,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              validator: Validadores.obrigatorio(
                'Informe a nota ou documento de origem',
              ),
            ),
          ),
          const Divider(height: 32),
          Text('Últimas movimentações', style: tema.textTheme.titleSmall),
          razao.when(
            loading: () => const Padding(
              padding: EdgeInsets.all(12),
              child: Center(child: CircularProgressIndicator()),
            ),
            error: (erro, _) => Text(mensagemDeErro(erro)),
            data: (pagina) => pagina.itens.isEmpty
                ? const Text('Nenhuma movimentação ainda.')
                : Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      for (final m in pagina.itens) _LinhaDoRazao(m),
                      if (pagina.total > pagina.itens.length)
                        Padding(
                          padding: const EdgeInsets.only(top: 8),
                          child: Text(
                            'Mostrando as ${pagina.itens.length} mais recentes de ${pagina.total}.',
                            style: tema.textTheme.bodySmall,
                          ),
                        ),
                    ],
                  ),
          ),
        ],
        erroGeral: erroGeral,
        botaoSalvar: BotaoComProgresso(
          rotulo: 'Registrar entrada',
          carregando: salvando,
          aoPressionar: _registrar,
        ),
      ),
    );
  }
}

class _LinhaDoRazao extends StatelessWidget {
  const _LinhaDoRazao(this.movimentacao);

  final Movimentacao movimentacao;

  @override
  Widget build(BuildContext context) {
    final m = movimentacao;
    final rotulo = switch (m.tipo) {
      TipoDeMovimentacao.entrada => 'Entrada +${m.quantidade}',
      TipoDeMovimentacao.baixa => 'Baixa -${m.quantidade}',
      TipoDeMovimentacao.estorno => 'Estorno +${m.quantidade}',
    };
    final custo = m.custoUnitarioCentavos;
    final detalhes = [
      formatarDataHora(m.criadoEm),
      if (custo != null) '${formatarReais(custo)} cada',
      if (m.documentoOrigem != null) m.documentoOrigem!,
    ].join(' · ');
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(rotulo, style: Theme.of(context).textTheme.titleMedium),
          Text(detalhes, style: Theme.of(context).textTheme.bodySmall),
        ],
      ),
    );
  }
}
