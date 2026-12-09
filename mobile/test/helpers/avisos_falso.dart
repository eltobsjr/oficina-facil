import 'dart:async';

import 'package:oficina_facil/features/avisos/domain/entities/aviso.dart';
import 'package:oficina_facil/features/avisos/domain/repositories/avisos_repository.dart';

Aviso aviso(
  String id, {
  TipoDeAviso tipo = TipoDeAviso.descontoPendente,
  bool lido = false,
  String osId = 'o1',
  int osNumero = 7,
}) => Aviso(
  id: id,
  tipo: tipo,
  lido: lido,
  criadoEm: DateTime.utc(2026, 12, 8, 12),
  osId: osId,
  osNumero: osNumero,
);

class AvisosFalso implements AvisosRepository {
  AvisosFalso([List<Aviso> iniciais = const []]) : avisos = [...iniciais];

  final List<Aviso> avisos;
  final lidos = <String>[];
  final _chegadas = StreamController<void>.broadcast();

  /// Grava o aviso e dá o sinal que o Realtime daria.
  void chegar(Aviso novo) {
    avisos.insert(0, novo);
    _chegadas.add(null);
  }

  @override
  Future<PaginaDeAvisos> listar({required int pagina}) async =>
      PaginaDeAvisos(itens: [...avisos], total: avisos.length, pagina: pagina);

  @override
  Future<void> marcarLido(String id) async {
    lidos.add(id);
    final i = avisos.indexWhere((a) => a.id == id);
    avisos[i] = avisos[i].marcadoComoLido();
  }

  @override
  Stream<void> chegadas() => _chegadas.stream;
}
