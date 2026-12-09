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
import '../../domain/entities/ordem_servico.dart';
import '../../domain/entities/pagamento.dart';
import '../providers/os_providers.dart';
import '../widgets/forma_rotulo.dart';

/// T21: o atendente informa os pagamentos e entrega o veículo.
class EntregaPage extends ConsumerWidget {
  const EntregaPage({super.key, required this.osId});

  final String osId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return CarregadorDeFormulario<OrdemServico>(
      dados: ref.watch(osDetalheProvider(osId)),
      titulo: 'Pagamento e entrega',
      aoVoltar: () => context.go(AppRoutes.os(osId)),
      rotuloVoltar: 'Voltar para a OS',
      aoTentarDeNovo: () => ref.invalidate(osDetalheProvider(osId)),
      construir: (os) => _Formulario(os: os),
    );
  }
}

class _Linha {
  _Linha(int centavos)
    : valor = TextEditingController(text: formatarCentavos(centavos));

  var forma = FormaDePagamento.dinheiro;
  final TextEditingController valor;

  int get centavos => centavosDoTexto(valor.text) ?? 0;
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
  late final _linhas = [_linha(widget.os.totalAPagarCentavos)];

  /// A diferença para o total se atualiza a cada tecla.
  _Linha _linha(int centavos) =>
      _Linha(centavos)..valor.addListener(() => setState(() {}));

  @override
  void dispose() {
    for (final linha in _linhas) {
      linha.valor.dispose();
    }
    super.dispose();
  }

  int get _falta =>
      widget.os.totalAPagarCentavos -
      _linhas.fold(0, (soma, l) => soma + l.centavos);

  Future<void> _entregar() async {
    if (_falta != 0) {
      setState(() => erroGeral = 'A soma precisa ser igual ao total.');
      return;
    }
    // Com total zero (desconto integral) não há pagamento a registrar.
    final pagamentos = [
      for (final l in _linhas)
        if (l.centavos > 0)
          Pagamento(forma: l.forma, valorCentavos: l.centavos),
    ];
    final repo = ref.read(osRepositoryProvider);
    final id = widget.os.id;
    final ok = await executar(() async {
      await repo.entregar(id, pagamentos);
    });
    if (!mounted) return;
    ref.invalidate(osDetalheProvider(id));
    ref.invalidate(osListaProvider);
    if (!ok) return;
    mostrar('Entrega registrada.');
    context.go(AppRoutes.os(id));
  }

  @override
  Widget build(BuildContext context) {
    final os = widget.os;
    final falta = _falta;
    return TelaComSubBarra(
      titulo: 'Entrega da OS ${os.numero}',
      aoVoltar: () => context.go(AppRoutes.os(os.id)),
      rotuloVoltar: 'Voltar para a OS',
      filho: CorpoDeFormulario(
        chave: _chave,
        campos: [
          Text(
            'Total: ${formatarReais(os.totalAPagarCentavos)}',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          for (final (i, linha) in _linhas.indexed) ...[
            DropdownButtonFormField<FormaDePagamento>(
              initialValue: linha.forma,
              decoration: InputDecoration(labelText: 'Forma ${i + 1}'),
              items: [
                for (final f in FormaDePagamento.values)
                  DropdownMenuItem(value: f, child: Text(f.rotulo)),
              ],
              onChanged: salvando ? null : (f) => linha.forma = f!,
            ),
            CampoDinheiro(
              rotulo: 'Valor ${i + 1}',
              controller: linha.valor,
              enabled: !salvando,
              permiteZero: true,
            ),
          ],
          OutlinedButton(
            onPressed: salvando || falta <= 0
                ? null
                : () => setState(() => _linhas.add(_linha(falta))),
            child: const Text('Adicionar outra forma'),
          ),
          if (falta != 0)
            Text(
              falta > 0
                  ? 'Falta ${formatarReais(falta)}'
                  : 'Passou ${formatarReais(-falta)}',
            ),
        ],
        erroGeral: erroGeral,
        botaoSalvar: BotaoComProgresso(
          rotulo: 'Registrar entrega',
          carregando: salvando,
          aoPressionar: _entregar,
        ),
      ),
    );
  }
}
