import '../entities/ordem_servico.dart';

/// Ordens de serviço. Erros da API sobem como `ApiException`; veículo com OS em andamento sobe
/// como `OsAtivaException`.
abstract interface class OsRepository {
  Future<PaginaDeOs> listar({required int pagina});

  Future<OrdemServico> detalhar(String id);

  Future<OrdemServico> abrir(DadosDaAbertura dados);
}
