import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../../core/lista_paginada.dart';
import '../../../../core/network/api_client.dart';
import '../../data/avisos_repository_api.dart';
import '../../data/chegadas_supabase.dart';
import '../../domain/entities/aviso.dart';
import '../../domain/repositories/avisos_repository.dart';

final avisosRepositoryProvider = Provider<AvisosRepository>(
  (ref) => AvisosRepositoryApi(
    ref.watch(apiClientProvider),
    () => chegadasDeAvisos(Supabase.instance.client),
  ),
);

class AvisosNotifier extends AsyncNotifier<ListaPaginada<Aviso>>
    with CarregaMais<Aviso> {
  @override
  Future<ListaPaginada<Aviso>> build() {
    final assinatura = ref
        .watch(avisosRepositoryProvider)
        .chegadas()
        .listen((_) => _atualizar());
    ref.onDispose(assinatura.cancel);
    return buscarPagina(1);
  }

  @override
  Future<ListaPaginada<Aviso>> buscarPagina(int pagina) async {
    final resultado = await ref
        .read(avisosRepositoryProvider)
        .listar(pagina: pagina);
    return ListaPaginada(
      itens: resultado.itens,
      total: resultado.total,
      pagina: resultado.pagina,
    );
  }

  Future<void> _atualizar() async {
    try {
      final nova = await buscarPagina(1);
      if (ref.mounted) state = AsyncData(nova);
    } catch (_) {
      // Fica a lista atual; abrir os avisos busca de novo.
    }
  }

  Future<void> marcarLido(String id) async {
    await ref.read(avisosRepositoryProvider).marcarLido(id);
    final atual = ref.mounted ? state.value : null;
    if (atual == null) return;
    state = AsyncData(
      atual.copiarCom(
        itens: [
          for (final a in atual.itens) a.id == id ? a.marcadoComoLido() : a,
        ],
      ),
    );
  }
}

/// Só existe enquanto há quem mostre avisos: ao sair da conta, o canal é fechado.
final avisosProvider =
    AsyncNotifierProvider.autoDispose<AvisosNotifier, ListaPaginada<Aviso>>(
      AvisosNotifier.new,
      retry: (_, _) => null,
    );

/// O aviso mais novo, se ele apareceu entre [antes] e [depois].
Aviso? avisoQueChegou(
  AsyncValue<ListaPaginada<Aviso>>? antes,
  AsyncValue<ListaPaginada<Aviso>> depois,
) {
  final anteriores = antes?.value;
  final novo = depois.value?.itens.firstOrNull;
  if (anteriores == null || novo == null) return null;
  return anteriores.itens.any((a) => a.id == novo.id) ? null : novo;
}
