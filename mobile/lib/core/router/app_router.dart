import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/autenticacao/presentation/pages/login_page.dart';
import '../../features/autenticacao/presentation/pages/paginas_de_sessao.dart';
import '../../features/autenticacao/presentation/providers/sessao_provider.dart';
import '../../features/avisos/presentation/pages/notificacoes_page.dart';
import '../../features/clientes/presentation/pages/cliente_form_page.dart';
import '../../features/clientes/presentation/pages/clientes_page.dart';
import '../../features/descontos/presentation/pages/descontos_page.dart';
import '../../features/faturamento/presentation/pages/faturamento_page.dart';
import '../../features/inicio/presentation/pages/inicio_page.dart';
import '../../features/ordem_servico/presentation/pages/abrir_os_page.dart';
import '../../features/ordem_servico/presentation/pages/aprovacao_page.dart';
import '../../features/ordem_servico/presentation/pages/diagnostico_page.dart';
import '../../features/ordem_servico/presentation/pages/entrega_page.dart';
import '../../features/ordem_servico/presentation/pages/execucao_page.dart';
import '../../features/ordem_servico/presentation/pages/orcamento_page.dart';
import '../../features/ordem_servico/presentation/pages/os_detalhe_page.dart';
import '../../features/ordem_servico/presentation/pages/os_page.dart';
import '../../features/pecas/presentation/pages/entrada_estoque_page.dart';
import '../../features/pecas/presentation/pages/peca_form_page.dart';
import '../../features/pecas/presentation/pages/pecas_page.dart';
import '../../features/servicos/presentation/pages/servico_form_page.dart';
import '../../features/servicos/presentation/pages/servicos_page.dart';
import '../../features/usuarios/presentation/pages/usuario_form_page.dart';
import '../../features/usuarios/presentation/pages/usuarios_page.dart';
import '../../features/veiculos/presentation/pages/veiculo_form_page.dart';
import '../../features/veiculos/presentation/pages/veiculos_do_cliente_page.dart';
import '../shell/app_shell.dart';
import 'redirecionamento.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  // O roteador reavalia o redirecionamento sempre que a sessão muda.
  final atualizacao = ValueNotifier<int>(0);
  ref.listen(sessaoProvider, (_, _) => atualizacao.value++);

  final roteador = GoRouter(
    initialLocation: AppRoutes.inicio,
    refreshListenable: atualizacao,
    redirect: (context, state) =>
        redirecionar(ref.read(sessaoProvider), state.matchedLocation),
    routes: [
      GoRoute(
        path: AppRoutes.login,
        builder: (context, state) => const LoginPage(),
      ),
      GoRoute(
        path: AppRoutes.carregando,
        builder: (context, state) => const CarregandoSessaoPage(),
      ),
      GoRoute(
        path: AppRoutes.semConexao,
        builder: (context, state) => const SemConexaoPage(),
      ),
      ShellRoute(
        builder: (context, state, filho) => AppShell(filho: filho),
        routes: [
          GoRoute(
            path: AppRoutes.inicio,
            builder: (context, state) => const InicioPage(),
          ),
          GoRoute(
            path: AppRoutes.ordens,
            builder: (context, state) => const OsPage(),
            routes: [
              // `nova` vem antes de `:id`, senão "nova" seria lido como um id.
              GoRoute(
                path: 'nova',
                builder: (context, state) => AbrirOsPage(
                  clienteId: state.uri.queryParameters['clienteId'],
                  veiculoId: state.uri.queryParameters['veiculoId'],
                ),
              ),
              GoRoute(
                path: ':id',
                builder: (context, state) =>
                    OsDetalhePage(osId: state.pathParameters['id']!),
                routes: [
                  GoRoute(
                    path: 'diagnostico',
                    builder: (context, state) =>
                        DiagnosticoPage(osId: state.pathParameters['id']!),
                  ),
                  GoRoute(
                    path: 'orcamento',
                    builder: (context, state) =>
                        OrcamentoPage(osId: state.pathParameters['id']!),
                  ),
                  GoRoute(
                    path: 'aprovacao',
                    builder: (context, state) =>
                        AprovacaoPage(osId: state.pathParameters['id']!),
                  ),
                  GoRoute(
                    path: 'execucao',
                    builder: (context, state) =>
                        ExecucaoPage(osId: state.pathParameters['id']!),
                  ),
                  GoRoute(
                    path: 'entrega',
                    builder: (context, state) =>
                        EntregaPage(osId: state.pathParameters['id']!),
                  ),
                ],
              ),
            ],
          ),
          GoRoute(
            path: AppRoutes.descontos,
            builder: (context, state) => const DescontosPage(),
          ),
          GoRoute(
            path: AppRoutes.faturamento,
            builder: (context, state) => const FaturamentoPage(),
          ),
          GoRoute(
            path: AppRoutes.notificacoes,
            builder: (context, state) => const NotificacoesPage(),
          ),
          GoRoute(
            path: AppRoutes.usuarios,
            builder: (context, state) => const UsuariosPage(),
            routes: [
              // `novo` vem antes de `:id`, senão "novo" seria lido como um id.
              GoRoute(
                path: 'novo',
                builder: (context, state) => const UsuarioFormPage(),
              ),
              GoRoute(
                path: ':id',
                builder: (context, state) =>
                    UsuarioFormPage(usuarioId: state.pathParameters['id']),
              ),
            ],
          ),
          GoRoute(
            path: AppRoutes.clientes,
            builder: (context, state) => const ClientesPage(),
            routes: [
              // `novo` vem antes de `:id`, senão "novo" seria lido como um id.
              GoRoute(
                path: 'novo',
                builder: (context, state) => ClienteFormPage(
                  paraOs: state.uri.queryParameters[AppRoutes.paraOs] != null,
                ),
              ),
              GoRoute(
                path: ':id',
                builder: (context, state) =>
                    ClienteFormPage(clienteId: state.pathParameters['id']),
                routes: [
                  GoRoute(
                    path: 'veiculos',
                    builder: (context, state) => VeiculosDoClientePage(
                      clienteId: state.pathParameters['id']!,
                    ),
                    routes: [
                      GoRoute(
                        path: 'novo',
                        builder: (context, state) => VeiculoFormPage(
                          clienteId: state.pathParameters['id']!,
                          paraOs:
                              state.uri.queryParameters[AppRoutes.paraOs] !=
                              null,
                        ),
                      ),
                      GoRoute(
                        path: ':veiculoId',
                        builder: (context, state) => VeiculoFormPage(
                          clienteId: state.pathParameters['id']!,
                          veiculoId: state.pathParameters['veiculoId'],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
          GoRoute(
            path: AppRoutes.servicos,
            builder: (context, state) => const ServicosPage(),
            routes: [
              // `novo` vem antes de `:id`, senão "novo" seria lido como um id.
              GoRoute(
                path: 'novo',
                builder: (context, state) => const ServicoFormPage(),
              ),
              GoRoute(
                path: ':id',
                builder: (context, state) =>
                    ServicoFormPage(servicoId: state.pathParameters['id']),
              ),
            ],
          ),
          GoRoute(
            path: AppRoutes.pecas,
            builder: (context, state) => const PecasPage(),
            routes: [
              // `novo` vem antes de `:id`, senão "novo" seria lido como um id.
              GoRoute(
                path: 'novo',
                builder: (context, state) => const PecaFormPage(),
              ),
              GoRoute(
                path: ':id',
                builder: (context, state) =>
                    PecaFormPage(pecaId: state.pathParameters['id']),
                routes: [
                  GoRoute(
                    path: 'entrada',
                    builder: (context, state) =>
                        EntradaEstoquePage(pecaId: state.pathParameters['id']!),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    ],
  );
  ref.onDispose(() {
    roteador.dispose();
    atualizacao.dispose();
  });
  return roteador;
});
