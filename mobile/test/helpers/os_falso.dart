import 'package:oficina_facil/features/ordem_servico/domain/entities/ordem_servico.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/status_ordem_servico.dart';
import 'package:oficina_facil/features/ordem_servico/domain/repositories/os_repository.dart';

OrdemServico ordem(String id, {int numero = 7, String? documento}) =>
    OrdemServico(
      id: id,
      numero: numero,
      status: StatusOrdemServico.aberta,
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
  Object? falharNaProxima;

  @override
  Future<PaginaDeOs> listar({required int pagina}) async =>
      PaginaDeOs(itens: ordens, total: ordens.length, pagina: pagina);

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
    required bool rascunho,
  }) async {
    diagnosticos.add((osId, texto, rascunho));
    return detalhar(osId);
  }
}
