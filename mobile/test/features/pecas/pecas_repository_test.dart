import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:oficina_facil/core/network/api_client.dart';
import 'package:oficina_facil/features/pecas/data/pecas_repository_api.dart';
import 'package:oficina_facil/features/pecas/domain/entities/movimentacao.dart';
import 'package:oficina_facil/features/pecas/domain/entities/peca.dart';

import '../../helpers/dio_falso.dart';

const _json = {
  'id': 'p1',
  'codigo': 'PC-001',
  'descricao': 'Filtro de óleo',
  'precoCentavos': 4590,
  'saldo': 2,
  'estoqueMinimo': 5,
  'abaixoDoMinimo': true,
  'ativo': true,
};

const _mov = {
  'id': 'm1',
  'pecaId': 'p1',
  'tipo': 'ENTRADA',
  'quantidade': 10,
  'custoUnitarioCentavos': 2500,
  'documentoOrigem': 'NF 123',
  'osId': null,
  'usuarioId': 'u1',
  'criadoEm': '2026-12-01T12:00:00.000Z',
};

const _jsonComSaldo12 = {
  'id': 'p1',
  'codigo': 'PC-001',
  'descricao': 'Filtro de óleo',
  'precoCentavos': 4590,
  'saldo': 12,
  'estoqueMinimo': 5,
  'abaixoDoMinimo': false,
  'ativo': true,
};

const _movBaixa = {
  'id': 'm2',
  'pecaId': 'p1',
  'tipo': 'BAIXA',
  'quantidade': 1,
  'custoUnitarioCentavos': null,
  'documentoOrigem': null,
  'osId': 'os1',
  'usuarioId': 'u1',
  'criadoEm': '2026-12-01T13:00:00.000Z',
};

({PecasRepositoryApi repo, AdaptadorFalso adaptador}) _montar(
  Map<String, RespostaFalsa> respostas,
) {
  final adaptador = AdaptadorFalso(respostas);
  final api = ApiClient(
    baseUrl: 'http://localhost:3000/api/v1',
    dio: Dio()..httpClientAdapter = adaptador,
  );
  return (repo: PecasRepositoryApi(api), adaptador: adaptador);
}

const _dados = DadosDaPeca(
  codigo: 'PC-001',
  descricao: 'Filtro de óleo',
  precoCentavos: 4590,
  estoqueMinimo: 5,
);

void main() {
  test('listar manda o filtro de estoque baixo e lê o alerta', () async {
    final m = _montar({
      'GET /pecas': const RespostaFalsa(200, {
        'itens': [_json],
        'total': 1,
        'pagina': 1,
        'limite': 20,
      }),
    });
    final pagina = await m.repo.listar(
      ' filtro ',
      pagina: 1,
      somenteAbaixoDoMinimo: true,
    );
    expect(m.adaptador.chamadas.single.queryParameters, {
      'pagina': 1,
      'limite': 20,
      'q': 'filtro',
      'abaixoDoMinimo': true,
    });
    expect(pagina.itens.single.abaixoDoMinimo, isTrue);
    expect(pagina.itens.single.precoCentavos, 4590);
  });

  test('listar sem filtro não manda abaixoDoMinimo', () async {
    final m = _montar({
      'GET /pecas': const RespostaFalsa(200, {
        'itens': <Object>[],
        'total': 0,
        'pagina': 1,
        'limite': 20,
      }),
    });
    await m.repo.listar('', pagina: 1);
    expect(
      m.adaptador.chamadas.single.queryParameters.containsKey('abaixoDoMinimo'),
      isFalse,
    );
  });

  test('criar e alterar nunca enviam o saldo (RN07)', () async {
    final m = _montar({
      'POST /pecas': const RespostaFalsa(201, _json),
      'PATCH /pecas/p1': const RespostaFalsa(200, _json),
    });
    await m.repo.criar(_dados);
    await m.repo.alterar('p1', _dados);
    for (final chamada in m.adaptador.chamadas) {
      final corpo = chamada.data as Map;
      expect(corpo.containsKey('saldo'), isFalse);
      expect(corpo['precoCentavos'], isA<int>());
    }
  });

  test('código repetido vira a exceção do domínio com o existente', () async {
    final m = _montar({
      'POST /pecas': const RespostaFalsa(409, {
        'erro': {
          'codigo': 'codigo_duplicado',
          'mensagem': 'Já existe uma peça com este código',
          'detalhes': {'existente': _json},
        },
      }),
    });
    await expectLater(
      m.repo.criar(_dados),
      throwsA(
        isA<CodigoDePecaDuplicadoException>().having(
          (e) => e.existente.id,
          'existente',
          'p1',
        ),
      ),
    );
  });

  test(
    'registrarEntrada manda inteiros em centavos e lê o saldo novo',
    () async {
      final m = _montar({
        'POST /pecas/p1/entradas': const RespostaFalsa(201, {
          'peca': _jsonComSaldo12,
          'movimentacao': _mov,
        }),
      });
      final r = await m.repo.registrarEntrada(
        'p1',
        const DadosDaEntrada(
          quantidade: 10,
          custoUnitarioCentavos: 2500,
          documentoOrigem: 'NF 123',
        ),
      );
      expect(m.adaptador.chamadas.single.data, {
        'quantidade': 10,
        'custoUnitarioCentavos': 2500,
        'documentoOrigem': 'NF 123',
      });
      expect(r.peca.saldo, 12);
      expect(r.movimentacao.tipo, TipoDeMovimentacao.entrada);
    },
  );

  test('movimentacoes lê o razão com data e tipo', () async {
    final m = _montar({
      'GET /pecas/p1/movimentacoes': const RespostaFalsa(200, {
        'itens': [_mov, _movBaixa],
        'total': 2,
        'pagina': 1,
        'limite': 20,
      }),
    });
    final r = await m.repo.movimentacoes('p1', pagina: 1);
    expect(r.itens.map((i) => i.tipo), [
      TipoDeMovimentacao.entrada,
      TipoDeMovimentacao.baixa,
    ]);
    expect(r.itens.first.criadoEm.toUtc().hour, 12);
    expect(r.itens.last.custoUnitarioCentavos, isNull);
  });
}
