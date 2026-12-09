import '../entities/aviso.dart';

/// Avisos do próprio usuário. Erros da API sobem como `ApiException`.
abstract interface class AvisosRepository {
  Future<PaginaDeAvisos> listar({required int pagina});

  Future<void> marcarLido(String id);

  /// Um evento a cada aviso novo; o conteúdo vem de [listar].
  Stream<void> chegadas();
}
