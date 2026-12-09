import 'package:oficina_facil/features/ordem_servico/domain/entities/consulta.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/execucao.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/orcamento.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/pagamento.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/ordem_servico.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/resposta_do_cliente.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/status_ordem_servico.dart';
import 'package:oficina_facil/features/ordem_servico/domain/repositories/os_repository.dart';

OrdemServico ordem(
  String id, {
  int numero = 7,
  String? documento,
  StatusOrdemServico status = StatusOrdemServico.aberta,
  List<ItemDoOrcamento> itensDoDiagnostico = const [],
  Orcamento? orcamento,
  List<Complemento> complementos = const [],
  List<PecaAprovada> pecasAprovadas = const [],
  List<PecaUsada> pecasUsadas = const [],
  int totalAPagarCentavos = 0,
}) => OrdemServico(
  id: id,
  numero: numero,
  status: status,
  itensDoDiagnostico: itensDoDiagnostico,
  orcamento: orcamento,
  complementos: complementos,
  pecasAprovadas: pecasAprovadas,
  pecasUsadas: pecasUsadas,
  totalAPagarCentavos: totalAPagarCentavos,
  abertaEm: DateTime.utc(2026, 12, 8, 12),
  clienteNome: 'Ana Lima',
  clienteDocumento: documento,
  clienteTelefone: documento == null ? null : '11912345678',
  placa: 'ABC1234',
  marca: 'Fiat',
  modelo: 'Uno',
  queixa: 'Barulho no freio',
  quilometragemEntrada: 81000,
);

class OsFalso implements OsRepository {
  OsFalso([List<OrdemServico> iniciais = const []]) : ordens = [...iniciais];

  final List<OrdemServico> ordens;
  final aberturas = <DadosDaAbertura>[];
  final diagnosticos = <(String, String, bool)>[];
  final itensDiagnosticados = <List<ItemDoOrcamento>>[];
  final orcamentos = <Orcamento>[];
  final confirmados = <String>[];
  final descontosPedidos = <String>[];
  final respostas = <RespostaDoCliente>[];
  final revisados = <String>[];
  final iniciadas = <String>[];
  final anotacoes = <String>[];
  final complementosPedidos = <(String, List<ItemDoOrcamento>)>[];
  final complementosRevisados = <Orcamento>[];
  final complementosRespondidos = <(String, RespostaDoCliente)>[];
  final lancadas = <(String, int)>[];
  final estornadas = <String>[];
  final concluidas = <String>[];
  final entregas = <List<Pagamento>>[];
  final cancelamentos = <(String, Map<String, String>)>[];
  final filtros = <FiltroDeOs>[];
  Object? falharNaProxima;

  @override
  Future<PaginaDeOs> listar({
    required int pagina,
    FiltroDeOs filtro = const FiltroDeOs(),
  }) async {
    filtros.add(filtro);
    final achadas = [
      for (final o in ordens)
        if (filtro.numero == null || o.numero == filtro.numero) o,
    ];
    return PaginaDeOs(itens: achadas, total: achadas.length, pagina: pagina);
  }

  @override
  Future<List<Transicao>> historico(String osId) async => [
    Transicao(
      para: StatusOrdemServico.aberta,
      usuarioNome: 'Ana de teste',
      quando: DateTime(2026, 12, 9, 9, 30),
    ),
  ];

  @override
  Future<OrdemServico> detalhar(String id) async =>
      ordens.firstWhere((o) => o.id == id);

  @override
  Future<OrdemServico> abrir(DadosDaAbertura dados) async {
    final falha = falharNaProxima;
    if (falha != null) {
      falharNaProxima = null;
      throw falha;
    }
    aberturas.add(dados);
    final nova = ordem('os-nova', numero: 8);
    ordens.add(nova);
    return nova;
  }

  @override
  Future<OrdemServico> diagnosticar(
    String osId,
    String texto, {
    List<ItemDoOrcamento> itens = const [],
    required bool rascunho,
  }) async {
    diagnosticos.add((osId, texto, rascunho));
    itensDiagnosticados.add(itens);
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> orcar(String osId, Orcamento orcamento) async {
    orcamentos.add(orcamento);
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> confirmarOrcamento(String osId) async {
    confirmados.add(osId);
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> solicitarDesconto(
    String osId, {
    String? complementoId,
  }) async {
    descontosPedidos.add(osId);
    final salvo = orcamentos.last;
    ordens[ordens.indexWhere((o) => o.id == osId)] = ordem(
      osId,
      status: StatusOrdemServico.diagnosticada,
      orcamento: Orcamento(
        itens: salvo.itens,
        descontoCentavos: salvo.descontoCentavos,
        autorizacao: AutorizacaoDeDesconto(
          status: StatusDaAutorizacao.pendente,
          descontoSolicitadoCentavos: salvo.descontoCentavos,
        ),
      ),
    );
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> responderOrcamento(
    String osId,
    RespostaDoCliente resposta,
  ) async {
    respostas.add(resposta);
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> revisarOrcamento(String osId) async {
    revisados.add(osId);
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> iniciarExecucao(String osId) async {
    final falha = falharNaProxima;
    if (falha != null) {
      falharNaProxima = null;
      throw falha;
    }
    iniciadas.add(osId);
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> anotar(String osId, String texto) async {
    anotacoes.add(texto);
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> pedirComplemento(
    String osId,
    String texto,
    List<ItemDoOrcamento> itens,
  ) async {
    complementosPedidos.add((texto, itens));
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> revisarComplemento(
    String osId,
    String complementoId,
    Orcamento orcamento,
  ) async {
    complementosRevisados.add(orcamento);
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> responderComplemento(
    String osId,
    String complementoId,
    RespostaDoCliente resposta,
  ) async {
    complementosRespondidos.add((complementoId, resposta));
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> lancarPeca(
    String osId,
    String pecaId,
    int quantidade,
  ) async {
    lancadas.add((pecaId, quantidade));
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> estornarPeca(String osId, String pecaUsadaId) async {
    estornadas.add(pecaUsadaId);
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> concluir(String osId) async {
    concluidas.add(osId);
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> entregar(String osId, List<Pagamento> pagamentos) async {
    entregas.add(pagamentos);
    return detalhar(osId);
  }

  @override
  Future<OrdemServico> cancelar(
    String osId,
    String motivo,
    Map<String, String> naoDevolver,
  ) async {
    cancelamentos.add((motivo, naoDevolver));
    return detalhar(osId);
  }
}
