import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:oficina_facil/core/perfil.dart';
import 'package:oficina_facil/core/periodo.dart';
import 'package:oficina_facil/core/router/acesso_por_perfil.dart';
import 'package:oficina_facil/core/router/app_router.dart';
import 'package:oficina_facil/core/shell/barra_de_abas.dart';
import 'package:oficina_facil/core/widgets/cartao_de_lista.dart';
import 'package:oficina_facil/core/router/redirecionamento.dart';
import 'package:oficina_facil/features/autenticacao/domain/entities/usuario_sessao.dart';
import 'package:oficina_facil/features/clientes/presentation/providers/clientes_providers.dart';
import 'package:oficina_facil/features/descontos/presentation/providers/descontos_providers.dart';
import 'package:oficina_facil/features/faturamento/domain/entities/faturamento.dart';
import 'package:oficina_facil/features/faturamento/domain/repositories/faturamento_repository.dart';
import 'package:oficina_facil/features/faturamento/presentation/providers/faturamento_providers.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/orcamento.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/status_ordem_servico.dart';
import 'package:oficina_facil/features/ordem_servico/presentation/providers/os_providers.dart';
import 'package:oficina_facil/features/pecas/presentation/providers/pecas_providers.dart';
import 'package:oficina_facil/features/servicos/presentation/providers/servicos_providers.dart';
import 'package:oficina_facil/features/usuarios/presentation/providers/usuarios_providers.dart';
import 'package:oficina_facil/features/veiculos/presentation/providers/veiculos_providers.dart';

import '../helpers/abrir_app.dart';
import '../helpers/autenticacao_falsa.dart';
import '../helpers/avisos_falso.dart';
import '../helpers/clientes_falso.dart';
import '../helpers/descontos_falso.dart';
import '../helpers/os_falso.dart';
import '../helpers/pecas_falso.dart';
import '../helpers/servicos_falso.dart';
import '../helpers/usuarios_falso.dart';
import '../helpers/veiculos_falso.dart';

const _nomeLongo = 'Maria Aparecida dos Santos Albuquerque Figueiredo';
const _descricaoLonga =
    'Jogo de pastilhas de freio dianteiro cerâmica para veículos de passeio';
const _valorAlto = 123456789;

class _FaturamentoFixo implements FaturamentoRepository {
  @override
  Future<Faturamento> consultar(Periodo periodo) async => const Faturamento(
    totalCentavos: _valorAlto,
    quantidade: 120,
    ticketMedioCentavos: _valorAlto,
    porForma: [TotalPorNome('PIX', _valorAlto)],
    porMecanico: [TotalPorNome(_nomeLongo, _valorAlto)],
    ordens: [
      OsFaturada(
        id: 'o1',
        numero: 123456,
        clienteNome: _nomeLongo,
        totalCentavos: _valorAlto,
      ),
    ],
  );
}

const _itens = [
  ItemDoOrcamento(
    tipo: TipoDeItem.peca,
    id: 'p1',
    descricao: _descricaoLonga,
    quantidade: 12,
    valorUnitarioCentavos: _valorAlto,
  ),
];

/// Cada rota com o estado de OS em que a tela dela é usada.
const _rotas = <String, StatusOrdemServico>{
  '/': StatusOrdemServico.aberta,
  '/os': StatusOrdemServico.aberta,
  '/os/nova': StatusOrdemServico.aberta,
  '/os/o1': StatusOrdemServico.emExecucao,
  '/os/o1/diagnostico': StatusOrdemServico.aberta,
  '/os/o1/orcamento': StatusOrdemServico.diagnosticada,
  '/os/o1/aprovacao': StatusOrdemServico.aguardandoAprovacao,
  '/os/o1/execucao': StatusOrdemServico.emExecucao,
  '/os/o1/entrega': StatusOrdemServico.concluida,
  '/descontos': StatusOrdemServico.aberta,
  '/faturamento': StatusOrdemServico.aberta,
  '/notificacoes': StatusOrdemServico.aberta,
  '/usuarios': StatusOrdemServico.aberta,
  '/usuarios/novo': StatusOrdemServico.aberta,
  '/usuarios/u1': StatusOrdemServico.aberta,
  '/clientes': StatusOrdemServico.aberta,
  '/clientes/novo': StatusOrdemServico.aberta,
  '/clientes/c1': StatusOrdemServico.aberta,
  '/clientes/c1/veiculos': StatusOrdemServico.aberta,
  '/clientes/c1/veiculos/novo': StatusOrdemServico.aberta,
  '/clientes/c1/veiculos/v1': StatusOrdemServico.aberta,
  '/servicos': StatusOrdemServico.aberta,
  '/servicos/novo': StatusOrdemServico.aberta,
  '/servicos/s1': StatusOrdemServico.aberta,
  '/pecas': StatusOrdemServico.aberta,
  '/pecas/novo': StatusOrdemServico.aberta,
  '/pecas/p1': StatusOrdemServico.aberta,
  '/pecas/p1/entrada': StatusOrdemServico.aberta,
};

/// Menor celular que o app atende, um celular comum, o mesmo com fonte ampliada e um monitor.
const _telas = <String, (Size, double)>{
  'celular pequeno 320x568': (Size(320, 568), 1),
  'celular 384x832': (Size(384, 832), 1),
  'celular pequeno com fonte 130%': (Size(320, 568), 1.3),
  'monitor 1366x768': (Size(1366, 768), 1),
};

Future<void> _carregarRoboto() async {
  final raiz = Platform.environment['FLUTTER_ROOT'];
  final pasta = '$raiz/bin/cache/artifacts/material_fonts';
  final carregador = FontLoader('Roboto');
  for (final peso in ['Regular', 'Medium', 'Bold']) {
    final bytes = File('$pasta/Roboto-$peso.ttf').readAsBytesSync();
    carregador.addFont(Future.value(ByteData.sublistView(bytes)));
  }
  await carregador.load();
}

Future<void> _visitar(
  WidgetTester tester,
  UsuarioSessao usuarioDaSessao,
  String rota,
  StatusOrdemServico status,
) async {
  await abrirApp(
    tester,
    tamanho: null,
    autenticacao: AutenticacaoFalsa(sessaoInicial: usuarioDaSessao),
    avisos: AvisosFalso([aviso('a1', osNumero: 123456)]),
    overrides: [
      osRepositoryProvider.overrideWithValue(
        OsFalso([
          ordem(
            'o1',
            numero: 123456,
            documento: cpfAna,
            status: status,
            itensDoDiagnostico: _itens,
            orcamento: const Orcamento(itens: _itens, descontoCentavos: 0),
            totalAPagarCentavos: _valorAlto,
          ),
        ]),
      ),
      clientesRepositoryProvider.overrideWithValue(
        ClientesFalso([cliente('c1', nome: _nomeLongo)]),
      ),
      veiculosRepositoryProvider.overrideWithValue(
        VeiculosFalso([veiculo('v1', modelo: 'Grand Siena Attractive')]),
      ),
      servicosRepositoryProvider.overrideWithValue(
        ServicosFalso([
          servico('s1', descricao: _descricaoLonga, valorCentavos: _valorAlto),
        ]),
      ),
      pecasRepositoryProvider.overrideWithValue(
        PecasFalso([
          peca('p1', descricao: _descricaoLonga, precoCentavos: _valorAlto),
        ]),
      ),
      usuariosRepositoryProvider.overrideWithValue(
        UsuariosFalso([usuario('u1', nome: _nomeLongo)]),
      ),
      descontosRepositoryProvider.overrideWithValue(
        DescontosFalso([solicitacao('d1')]),
      ),
      faturamentoRepositoryProvider.overrideWithValue(_FaturamentoFixo()),
    ],
  );
  final container = ProviderScope.containerOf(
    tester.element(find.byType(MaterialApp)),
  );
  final roteador = container.read(appRouterProvider)..go(rota);
  await tester.pumpAndSettle();

  // Sem isto, um perfil sem acesso mediria a tela para onde foi redirecionado.
  final chegou = roteador.routerDelegate.currentConfiguration.uri.path;
  final permitido = AcessoPorPerfil.permite(usuarioDaSessao.perfil, rota);
  expect(chegou, permitido ? rota : AppRoutes.inicio);
}

void main() {
  setUpAll(_carregarRoboto);

  test('toda rota da lista é alcançada por ao menos um perfil', () {
    for (final rota in _rotas.keys) {
      final alcancam = Perfil.values.where(
        (p) => AcessoPorPerfil.permite(p, rota),
      );
      expect(alcancam, isNotEmpty, reason: rota);
    }
  });

  for (final MapEntry(key: nome, value: (tamanho, escala)) in _telas.entries) {
    group('020 CA01 e CA02: $nome', () {
      for (final usuarioDaSessao in [
        usuarioGerente,
        usuarioAtendente,
        usuarioMecanico,
        usuarioAlmoxarife,
      ]) {
        for (final MapEntry(key: rota, value: status) in _rotas.entries) {
          testWidgets('${usuarioDaSessao.perfil.name} em $rota não estoura', (
            tester,
          ) async {
            usarTela(tester, tamanho);
            tester.platformDispatcher.textScaleFactorTestValue = escala;
            addTearDown(
              tester.platformDispatcher.clearTextScaleFactorTestValue,
            );

            await _visitar(tester, usuarioDaSessao, rota, status);

            expect(tester.takeException(), isNull);
          });
        }
      }
    });
  }

  testWidgets('020 CA01: na barra de abas do celular o rótulo sai inteiro', (
    tester,
  ) async {
    usarTela(tester, const Size(320, 568));
    await _visitar(tester, usuarioGerente, '/', StatusOrdemServico.aberta);

    for (final rotulo in ['Descontos', 'Faturamento']) {
      final texto = tester.renderObject<RenderParagraph>(
        find.descendant(
          of: find.byType(BarraDeAbas),
          matching: find.text(rotulo),
        ),
      );
      expect(texto.didExceedMaxLines, isFalse, reason: rotulo);
    }
  });

  for (final (largura, colunas) in [(320.0, 1), (384.0, 2)]) {
    testWidgets(
      '020 CA01: em $largura px os atalhos ocupam $colunas coluna(s)',
      (tester) async {
        usarTela(tester, Size(largura, 832));
        await _visitar(tester, usuarioGerente, '/', StatusOrdemServico.aberta);

        final esquerdas = {
          for (final cartao in tester.widgetList(find.byType(CartaoDeLista)))
            tester.getTopLeft(find.byWidget(cartao)).dx,
        };
        expect(esquerdas, hasLength(colunas));
      },
    );
  }
}
