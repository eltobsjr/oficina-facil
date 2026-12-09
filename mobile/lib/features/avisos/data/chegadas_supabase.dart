import 'dart:async';

import 'package:supabase_flutter/supabase_flutter.dart';

/// Sinal de `INSERT` em `public.avisos` pelo Realtime (a RLS entrega só os do usuário). É a
/// única leitura direta do app no banco, e a linha recebida é ignorada.
Stream<void> chegadasDeAvisos(SupabaseClient cliente) {
  RealtimeChannel? canal;
  late final StreamController<void> controlador;
  controlador = StreamController<void>(
    onListen: () {
      canal = cliente
          .channel('avisos')
          .onPostgresChanges(
            event: PostgresChangeEvent.insert,
            schema: 'public',
            table: 'avisos',
            callback: (_) => controlador.add(null),
          )
          .subscribe();
    },
    onCancel: () async {
      final aberto = canal;
      if (aberto != null) await cliente.removeChannel(aberto);
    },
  );
  return controlador.stream;
}
