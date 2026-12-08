import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:oficina_facil/core/network/api_client.dart';
import 'package:oficina_facil/features/ordem_servico/data/os_repository_api.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/ordem_servico.dart';
import 'package:oficina_facil/features/ordem_servico/domain/entities/status_ordem_servico.dart';

import '../../helpers/dio_falso.dart';

const _json = {
  'id': 'o1',
  'numero': 7,
  'status': 'EM_EXECUCAO',
  'abertaEm': '2026-12-08T12:00:00.000Z',
  'cliente': {'id': 'c1', 'nome': 'Ana Lima'},
  'veiculo': {'id': 'v1', 'placa': 'ABC1234', 'marca': 'Fiat', 'modelo': 'Uno'},
};

const _dados = DadosDaAbertura(
  clienteId: 'c1',
  veiculoId: 'v1',
  queixa: 'Freio',
  quilometragemEntrada: 10,
);

({OsRepositoryApi repo, AdaptadorFalso adaptador}) _montar(
  Map<String, RespostaFalsa> respostas,
) {
  final adaptador = AdaptadorFalso(respostas);
  final api = ApiClient(
    baseUrl: 'http://localhost:3000/api/v1',
    dio: Dio()..httpClientAdapter = adaptador,
  );
  return (repo: OsRepositoryApi(api), adaptador: adaptador);
}

void main() {
  test('lê a OS, sem documento quando a API o omite', () async {
    final m = _montar({'GET /os/o1': const RespostaFalsa(200, _json)});
    final os = await m.repo.detalhar('o1');
    expect(os.status, StatusOrdemServico.emExecucao);
    expect(os.clienteDocumento, isNull);
  });

  test('o 409 de OS ativa vira OsAtivaException', () async {
    final m = _montar({
      'POST /os': const RespostaFalsa(409, {
        'erro': {
          'codigo': 'veiculo_com_os_ativa',
          'mensagem': 'Este veículo já tem a OS 7 em andamento',
          'detalhes': {
            'existente': {'id': 'o1', 'numero': 7, 'status': 'ABERTA'},
          },
        },
      }),
    });
    await expectLater(
      m.repo.abrir(_dados),
      throwsA(isA<OsAtivaException>().having((e) => e.numero, 'numero', 7)),
    );
  });
}
