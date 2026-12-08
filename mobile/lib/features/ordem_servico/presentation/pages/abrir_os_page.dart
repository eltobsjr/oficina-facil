import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/erro/mensagem_de_erro.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/validacao/validadores.dart';
import '../../../../core/widgets/aviso_de_erro.dart';
import '../../../../core/widgets/botao_com_progresso.dart';
import '../../../../core/widgets/campo_rotulado.dart';
import '../../../../core/widgets/corpo_de_formulario.dart';
import '../../../../core/widgets/estado_de_formulario.dart';
import '../../../../core/widgets/estados.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../../clientes/presentation/providers/clientes_providers.dart';
import '../../../clientes/presentation/widgets/seletor_cliente.dart';
import '../../../veiculos/domain/entities/veiculo.dart';
import '../../../veiculos/presentation/providers/veiculos_providers.dart';
import '../../../veiculos/presentation/widgets/veiculo_tile.dart';
import '../../domain/entities/ordem_servico.dart';
import '../providers/os_providers.dart';

/// T13: abrir OS. O cliente e o veículo escolhidos podem vir na rota, na volta de um cadastro.
class AbrirOsPage extends ConsumerStatefulWidget {
  const AbrirOsPage({super.key, this.clienteId, this.veiculoId});

  final String? clienteId;
  final String? veiculoId;

  @override
  ConsumerState<AbrirOsPage> createState() => _AbrirOsPageState();
}

class _AbrirOsPageState extends ConsumerState<AbrirOsPage>
    with EstadoDeFormulario<AbrirOsPage> {
  final _chave = GlobalKey<FormState>();
  final _queixa = TextEditingController();
  final _quilometragem = TextEditingController();
  late String? _clienteId = widget.clienteId;
  late String? _veiculoId = widget.veiculoId;
  OsAtivaException? _osAtiva;

  @override
  void dispose() {
    _queixa.dispose();
    _quilometragem.dispose();
    super.dispose();
  }

  @override
  void limparErros() => _osAtiva = null;

  @override
  bool tratarErro(Object erro) {
    if (erro is! OsAtivaException) return false;
    _osAtiva = erro;
    return true;
  }

  void _escolherCliente(String? id) => setState(() {
    _clienteId = id;
    _veiculoId = null;
    _osAtiva = null;
  });

  Future<void> _abrir(Veiculo? veiculo) async {
    final valido = _chave.currentState!.validate();
    if (veiculo == null) {
      setState(() => erroGeral = 'Escolha o cliente e o veículo.');
      return;
    }
    if (!valido) return;
    final repo = ref.read(osRepositoryProvider);
    late final OrdemServico aberta;
    final ok = await executar(() async {
      aberta = await repo.abrir(
        DadosDaAbertura(
          clienteId: veiculo.clienteId,
          veiculoId: veiculo.id,
          queixa: _queixa.text.trim(),
          quilometragemEntrada: int.parse(_quilometragem.text),
        ),
      );
    });
    if (!ok || !mounted) return;
    ref.invalidate(veiculosDoClienteProvider(veiculo.clienteId));
    mostrar('OS ${aberta.numero} aberta.');
    context.go(AppRoutes.os(aberta.id));
  }

  @override
  Widget build(BuildContext context) {
    final clienteId = _clienteId;
    final veiculos = clienteId == null
        ? null
        : ref.watch(veiculosDoClienteProvider(clienteId));
    final veiculo = veiculos?.value
        ?.where((v) => v.id == _veiculoId && v.ativo)
        .firstOrNull;
    final km = int.tryParse(_quilometragem.text);
    final osAtiva = _osAtiva;

    return TelaComSubBarra(
      titulo: 'Abrir OS',
      aoVoltar: () => context.go(AppRoutes.ordens),
      rotuloVoltar: 'Voltar para as OS',
      filho: CorpoDeFormulario(
        chave: _chave,
        campos: [
          if (clienteId == null) ...[
            SeletorCliente(aoSelecionar: (c) => _escolherCliente(c.id)),
            OutlinedButton(
              onPressed: () => context.go(AppRoutes.clienteNovoParaOs),
              child: const Text('Cadastrar cliente'),
            ),
          ] else ...[
            CampoRotulado(
              rotulo: 'Cliente',
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      ref
                              .watch(clienteDetalheProvider(clienteId))
                              .value
                              ?.nome ??
                          '',
                      style: Theme.of(context).textTheme.bodyLarge,
                    ),
                  ),
                  TextButton(
                    onPressed: salvando ? null : () => _escolherCliente(null),
                    child: const Text('Trocar cliente'),
                  ),
                ],
              ),
            ),
            veiculos!.when(
              loading: () => const Carregando(),
              error: (erro, _) => AvisoDeErro(mensagemDeErro(erro)),
              data: (itens) => Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 12,
                children: [
                  for (final v in itens.where((v) => v.ativo))
                    Semantics(
                      selected: v.id == _veiculoId,
                      child: DecoratedBox(
                        position: DecorationPosition.foreground,
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(
                            AppTheme.raioCartao,
                          ),
                          border: v.id == _veiculoId
                              ? Border.all(color: AppTheme.acao, width: 2)
                              : null,
                        ),
                        child: VeiculoTile(
                          veiculo: v,
                          aoTocar: () => setState(() {
                            _veiculoId = v.id;
                            _osAtiva = null;
                            erroGeral = null;
                          }),
                        ),
                      ),
                    ),
                  OutlinedButton(
                    onPressed: () =>
                        context.go(AppRoutes.veiculoNovoParaOs(clienteId)),
                    child: const Text('Cadastrar veículo'),
                  ),
                ],
              ),
            ),
          ],
          CampoRotulado(
            rotulo: 'Queixa do cliente',
            child: TextFormField(
              controller: _queixa,
              enabled: !salvando,
              minLines: 3,
              maxLines: 6,
              maxLength: 2000,
              textCapitalization: TextCapitalization.sentences,
              validator: Validadores.obrigatorio(
                'Descreva a queixa do cliente',
              ),
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              CampoRotulado(
                rotulo: 'Quilometragem de entrada',
                child: TextFormField(
                  controller: _quilometragem,
                  enabled: !salvando,
                  keyboardType: TextInputType.number,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  decoration: const InputDecoration(suffixText: 'km'),
                  onChanged: (_) => setState(() {}),
                  validator: Validadores.inteiroEntre(
                    vazio: 'Informe a quilometragem',
                    invalido: 'Quilometragem inválida',
                    minimo: 0,
                  ),
                ),
              ),
              if (veiculo != null && km != null && km < veiculo.quilometragem)
                Semantics(
                  liveRegion: true,
                  child: Text(
                    'Menor que a registrada no veículo '
                    '(${veiculo.quilometragem} km). Confira antes de abrir.',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ),
            ],
          ),
          if (osAtiva != null) ...[
            AvisoDeErro(
              'Este veículo já tem a OS ${osAtiva.numero} em andamento.',
            ),
            TextButton(
              onPressed: () => context.go(AppRoutes.os(osAtiva.id)),
              child: Text('Ver a OS ${osAtiva.numero}'),
            ),
          ],
        ],
        erroGeral: erroGeral,
        botaoSalvar: BotaoComProgresso(
          rotulo: 'Abrir OS',
          carregando: salvando,
          aoPressionar: () => _abrir(veiculo),
        ),
      ),
    );
  }
}
