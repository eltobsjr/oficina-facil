import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/api_client.dart';
import '../../../../core/periodo.dart';
import '../../data/faturamento_repository_api.dart';
import '../../domain/entities/faturamento.dart';
import '../../domain/repositories/faturamento_repository.dart';

final faturamentoRepositoryProvider = Provider<FaturamentoRepository>(
  (ref) => FaturamentoRepositoryApi(ref.watch(apiClientProvider)),
);

final faturamentoProvider = FutureProvider.autoDispose
    .family<Faturamento, Periodo>(
      (ref, periodo) =>
          ref.read(faturamentoRepositoryProvider).consultar(periodo),
      retry: (_, _) => null,
    );
