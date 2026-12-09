import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/erro/mensagem_de_erro.dart';
import '../../../../core/formatacao/contato.dart';
import '../../../../core/formatacao/data_hora.dart';
import '../../../../core/formatacao/dinheiro.dart';
import '../../../../core/perfil.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/widgets/campo_rotulado.dart';
import '../../../../core/widgets/carregador_de_formulario.dart';
import '../../../../core/widgets/largura_maxima.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../../../core/widgets/tile_escuro.dart';
import '../../../autenticacao/presentation/providers/sessao_provider.dart';
import '../../domain/entities/orcamento.dart';
import '../../domain/entities/ordem_servico.dart';
import '../../domain/entities/status_ordem_servico.dart';
import '../providers/os_providers.dart';
import '../widgets/cancelar_dialog.dart';
import '../widgets/forma_rotulo.dart';
import '../widgets/historico_da_os.dart';
import '../widgets/situacao_do_complemento_rotulo.dart';
import '../widgets/status_rotulo.dart';

/// T15: dados de uma OS. Orçamento, peças, histórico e ações chegam nas próximas features.
class OsDetalhePage extends ConsumerWidget {
  const OsDetalhePage({super.key, required this.osId});

  final String osId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    void voltar() => context.go(AppRoutes.ordens);
    final perfil = ref.watch(sessaoProvider).value?.perfil;
    return CarregadorDeFormulario<OrdemServico>(
      dados: ref.watch(osDetalheProvider(osId)),
      titulo: 'OS',
      aoVoltar: voltar,
      rotuloVoltar: 'Voltar para as OS',
      aoTentarDeNovo: () => ref.invalidate(osDetalheProvider(osId)),
      construir: (os) {
        final documento = os.clienteDocumento;
        final telefone = os.clienteTelefone;
        return TelaComSubBarra(
          titulo: 'OS ${os.numero}',
          aoVoltar: voltar,
          rotuloVoltar: 'Voltar para as OS',
          filho: SingleChildScrollView(
            child: Column(
              children: [
                TileEscuro(
                  legenda: os.status.rotulo,
                  titulo: '${os.placa} · ${os.marca} ${os.modelo}',
                  apoio: 'Aberta em ${formatarDataHora(os.abertaEm)}',
                ),
                LarguraMaxima(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      spacing: 16,
                      children: [
                        _Dado('Cliente', os.clienteNome),
                        if (documento != null && telefone != null)
                          _Dado(
                            'Contato',
                            contatoFormatado(documento, telefone),
                          ),
                        _Dado('Queixa do cliente', os.queixa ?? ''),
                        _Dado(
                          'Quilometragem de entrada',
                          '${os.quilometragemEntrada} km',
                        ),
                        if (os.diagnostico != null)
                          _Dado(
                            os.diagnosticoFinalizado
                                ? 'Diagnóstico'
                                : 'Rascunho do diagnóstico',
                            [
                              os.diagnostico!,
                              for (final i in os.itensDoDiagnostico)
                                '${i.quantidade} × ${i.descricao}',
                            ].join('\n'),
                          ),
                        if (os.status == StatusOrdemServico.concluida ||
                            os.status == StatusOrdemServico.entregue)
                          _Dado(
                            'Total a pagar',
                            formatarReais(os.totalAPagarCentavos),
                          ),
                        if (os.pecasUsadas.isNotEmpty)
                          _Dado(
                            'Peças usadas',
                            [
                              for (final u in os.pecasUsadas)
                                '${u.quantidade} × ${u.descricao}',
                            ].join('\n'),
                          ),
                        if (os.pagamentos.isNotEmpty)
                          _Dado(
                            'Pagamento',
                            [
                              for (final p in os.pagamentos)
                                '${p.forma.rotulo}: '
                                    '${formatarReais(p.valorCentavos)}',
                            ].join('\n'),
                          ),
                        if (os.motivoCancelamento case final motivo?)
                          _Dado('Motivo do cancelamento', motivo),
                        if (perfil == Perfil.atendente &&
                            os.status == StatusOrdemServico.concluida)
                          FilledButton(
                            onPressed: () =>
                                context.go(AppRoutes.entrega(os.id)),
                            child: const Text('Pagamento e entrega'),
                          ),
                        if (perfil == Perfil.mecanico &&
                            os.status == StatusOrdemServico.aberta)
                          FilledButton(
                            onPressed: () =>
                                context.go(AppRoutes.diagnostico(os.id)),
                            child: const Text('Diagnosticar'),
                          ),
                        if (os.orcamento != null)
                          _Dado('Orçamento', _resumo(os.orcamento!)),
                        for (final c in os.complementos)
                          _Dado(
                            'Complemento ${c.numero} (${c.situacao.rotulo})',
                            '${c.pedido}\n${_resumo(c.orcamento)}',
                          ),
                        if (os.observacoes.isNotEmpty)
                          _Dado(
                            'Andamento',
                            [
                              for (final o in os.observacoes)
                                '${formatarDataHora(o.criadoEm)}: ${o.texto}',
                            ].join('\n'),
                          ),
                        if (perfil == Perfil.mecanico &&
                            (os.status == StatusOrdemServico.aprovada ||
                                os.status == StatusOrdemServico.emExecucao))
                          FilledButton(
                            onPressed: () =>
                                context.go(AppRoutes.execucao(os.id)),
                            child: const Text('Abrir execução'),
                          ),
                        if (perfil == Perfil.atendente &&
                            os.complementoPendente != null)
                          FilledButton(
                            onPressed: () =>
                                context.go(AppRoutes.orcamento(os.id)),
                            child: const Text('Revisar complemento'),
                          ),
                        if (perfil == Perfil.atendente &&
                            os.status == StatusOrdemServico.diagnosticada)
                          FilledButton(
                            onPressed: () =>
                                context.go(AppRoutes.orcamento(os.id)),
                            child: const Text('Montar orçamento'),
                          ),
                        if (perfil == Perfil.atendente &&
                            os.status ==
                                StatusOrdemServico.aguardandoAprovacao) ...[
                          FilledButton(
                            onPressed: () =>
                                context.go(AppRoutes.aprovacao(os.id)),
                            child: const Text('Registrar resposta do cliente'),
                          ),
                          OutlinedButton(
                            onPressed: () => _revisar(context, ref, os.id),
                            child: const Text('Revisar orçamento'),
                          ),
                        ],
                        if (os.cancelavel &&
                            (perfil == Perfil.atendente ||
                                perfil == Perfil.gerente))
                          TextButton(
                            onPressed: () => _cancelar(context, ref, os),
                            child: const Text('Cancelar OS'),
                          ),
                        HistoricoDaOs(osId: os.id),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

String _resumo(Orcamento o) => [
  for (final i in o.itens)
    '${i.quantidade} × ${i.descricao}: '
        '${formatarReais(i.quantidade * i.valorUnitarioCentavos)}',
  'Desconto: ${formatarReais(o.descontoCentavos)}',
  'Total: ${formatarReais(o.totalCentavos)}',
].join('\n');

Future<void> _revisar(BuildContext context, WidgetRef ref, String id) async {
  final avisos = ScaffoldMessenger.of(context);
  try {
    await ref.read(osRepositoryProvider).revisarOrcamento(id);
  } catch (erro) {
    avisos.showSnackBar(SnackBar(content: Text(mensagemDeErro(erro))));
    return;
  }
  ref.invalidate(osDetalheProvider(id));
  ref.invalidate(osListaProvider);
  if (context.mounted) context.go(AppRoutes.orcamento(id));
}

Future<void> _cancelar(
  BuildContext context,
  WidgetRef ref,
  OrdemServico os,
) async {
  final pedido = await showDialog<Cancelamento>(
    context: context,
    builder: (_) => CancelarDialog(usadas: os.pecasUsadas),
  );
  if (pedido == null || !context.mounted) return;
  final avisos = ScaffoldMessenger.of(context);
  final container = ProviderScope.containerOf(context, listen: false);
  var mensagem = 'OS cancelada.';
  try {
    await ref
        .read(osRepositoryProvider)
        .cancelar(os.id, pedido.motivo, pedido.naoDevolver);
  } catch (erro) {
    mensagem = mensagemDeErro(erro);
  }
  container.invalidate(osDetalheProvider(os.id));
  container.invalidate(osHistoricoProvider(os.id));
  container.invalidate(osListaProvider);
  avisos.showSnackBar(SnackBar(content: Text(mensagem)));
}

class _Dado extends StatelessWidget {
  const _Dado(this.rotulo, this.valor);

  final String rotulo;
  final String valor;

  @override
  Widget build(BuildContext context) => CampoRotulado(
    rotulo: rotulo,
    child: Text(valor, style: Theme.of(context).textTheme.bodyLarge),
  );
}
