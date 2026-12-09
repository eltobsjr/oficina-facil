import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/erro/mensagem_de_erro.dart';
import '../../../../core/formatacao/dinheiro.dart';
import '../../../../core/periodo.dart';
import '../../../../core/relogio.dart';
import '../../../../core/router/redirecionamento.dart';
import '../../../../core/widgets/botao_de_periodo.dart';
import '../../../../core/widgets/estados.dart';
import '../../../../core/widgets/largura_maxima.dart';
import '../../../../core/widgets/tela_com_sub_barra.dart';
import '../../domain/entities/faturamento.dart';
import '../providers/faturamento_providers.dart';

/// T23: o gerente vê o que entrou no período. Começa no mês corrente.
class FaturamentoPage extends ConsumerStatefulWidget {
  const FaturamentoPage({super.key});

  @override
  ConsumerState<FaturamentoPage> createState() => _FaturamentoPageState();
}

class _FaturamentoPageState extends ConsumerState<FaturamentoPage> {
  late Periodo _periodo = _mesCorrente();

  Periodo _mesCorrente() {
    final hoje = ref.read(relogioProvider).agora();
    return Periodo(
      DateTime(hoje.year, hoje.month),
      DateTime(hoje.year, hoje.month, hoje.day),
    );
  }

  @override
  Widget build(BuildContext context) {
    final dados = ref.watch(faturamentoProvider(_periodo));
    return TelaComSubBarra(
      titulo: 'Faturamento',
      filho: LarguraMaxima(
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            BotaoDePeriodo(
              periodo: _periodo,
              aoEscolher: (p) => setState(() => _periodo = p),
            ),
            const SizedBox(height: 16),
            ...dados.when(
              loading: () => const [Carregando()],
              error: (erro, _) => [
                EstadoErro(
                  mensagem: mensagemDeErro(erro),
                  aoTentarDeNovo: () =>
                      ref.invalidate(faturamentoProvider(_periodo)),
                ),
              ],
              data: (f) => _resumo(context, f),
            ),
          ],
        ),
      ),
    );
  }

  List<Widget> _resumo(BuildContext context, Faturamento f) {
    final tema = Theme.of(context).textTheme;
    return [
      Text(formatarReais(f.totalCentavos), style: tema.headlineMedium),
      Text(
        'OS entregues: ${f.quantidade} · '
        'Ticket médio: ${formatarReais(f.ticketMedioCentavos)}',
      ),
      for (final (titulo, grupos) in [
        (
          'Por forma de pagamento',
          [
            for (final g in f.porForma)
              TotalPorNome(_forma(g.nome), g.totalCentavos),
          ],
        ),
        ('Por mecânico', f.porMecanico),
        ('Por serviço, antes do desconto', f.porServico),
      ])
        if (grupos.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text(titulo, style: tema.titleMedium),
          for (final g in grupos)
            ListTile(
              contentPadding: EdgeInsets.zero,
              dense: true,
              title: Text(g.nome),
              trailing: Text(formatarReais(g.totalCentavos)),
            ),
        ],
      if (f.ordens.isNotEmpty) ...[
        const SizedBox(height: 16),
        Text('Ordens de serviço', style: tema.titleMedium),
        for (final o in f.ordens)
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text('OS ${o.numero} · ${o.clienteNome}'),
            trailing: Text(formatarReais(o.totalCentavos)),
            onTap: () => context.go(AppRoutes.os(o.id)),
          ),
      ],
    ];
  }

  static String _forma(String codigo) => switch (codigo) {
    'DINHEIRO' => 'Dinheiro',
    'CARTAO' => 'Cartão',
    'PIX' => 'Pix',
    _ => codigo,
  };
}
