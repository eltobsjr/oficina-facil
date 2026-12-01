import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:oficina_facil/core/network/api_client.dart';
import 'package:oficina_facil/core/network/api_exception.dart';
import 'package:oficina_facil/features/servicos/data/servicos_repository_api.dart';
import 'package:oficina_facil/features/servicos/domain/entities/servico.dart';

import '../../helpers/dio_falso.dart';

const _json = {
  'id': 's1',
  'codigo': 'SRV-001',
  'descricao': 'Troca de óleo',
  'valorCentavos': 8000,
  'tempoEstimadoMin': 30,
  'ativo': true,
};

const _jsonInativo = {
  'id': 's1',
  'codigo': 'SRV-001',
  'descricao': 'Troca de óleo',
  'valorCentavos': 8000,
  'tempoEstimadoMin': 30,
  'ativo': false,
};

({ServicosRepositoryApi repo, AdaptadorFalso adaptador}) _montar(
  Map<String, RespostaFalsa> respostas,
) {
  final adaptador = AdaptadorFalso(respostas);
  final api = ApiClient(
    baseUrl: 'http://localhost:3000/api/v1',
    dio: Dio()..httpClientAdapter = adaptador,
  );
  return (repo: ServicosRepositoryApi(api), adaptador: adaptador);
}

const _dados = DadosDoServico(
  codigo: 'SRV-001',
  descricao: 'Troca de óleo',
  valorCentavos: 8000,
  tempoEstimadoMin: 30,
);

Map<String, dynamic> _pagina(List<Object> itens, int total) => {
  'itens': itens,
  'total': total,
  'pagina': 1,
  'limite': 20,
};

void main() {
  test('listar manda a busca e lê o valor em centavos', () async {
    final m = _montar({
      'GET /servicos': RespostaFalsa(200, _pagina([_json], 1)),
    });

    final pagina = await m.repo.listar(' óleo ', pagina: 1);

    expect(m.adaptador.chamadas.single.queryParameters, {
      'pagina': 1,
      'limite': 20,
      'q': 'óleo',
    });
    expect(pagina.itens.single.valorCentavos, 8000);
    expect(pagina.itens.single.tempoEstimadoMin, 30);
  });

  test('listar com filtro de ativo manda o parâmetro', () async {
    final m = _montar({'GET /servicos': RespostaFalsa(200, _pagina([], 0))});
    await m.repo.listar('', pagina: 1, somenteAtivos: true);
    expect(m.adaptador.chamadas.single.queryParameters['ativo'], true);
  });

  test('criar manda o valor como inteiro em centavos', () async {
    final m = _montar({'POST /servicos': const RespostaFalsa(201, _json)});
    await m.repo.criar(_dados);
    final corpo = m.adaptador.chamadas.single.data as Map;
    expect(corpo['valorCentavos'], isA<int>());
    expect(corpo['valorCentavos'], 8000);
  });

  test('código repetido vira a exceção do domínio com o existente', () async {
    final m = _montar({
      'POST /servicos': const RespostaFalsa(409, {
        'erro': {
          'codigo': 'codigo_duplicado',
          'mensagem': 'Já existe um serviço com este código',
          'detalhes': {'existente': _json},
        },
      }),
    });
    await expectLater(
      m.repo.criar(_dados),
      throwsA(
        isA<CodigoDeServicoDuplicadoException>().having(
          (e) => e.existente.id,
          'existente',
          's1',
        ),
      ),
    );
  });

  test('outros erros sobem como ApiException', () async {
    final m = _montar({
      'POST /servicos': const RespostaFalsa(403, {
        'erro': {'codigo': 'proibido', 'mensagem': 'Sem permissão'},
      }),
    });
    await expectLater(m.repo.criar(_dados), throwsA(isA<ApiException>()));
  });

  test('alterar e inativar chamam as rotas certas', () async {
    final m = _montar({
      'PATCH /servicos/s1': const RespostaFalsa(200, _json),
      'POST /servicos/s1/inativar': const RespostaFalsa(200, _jsonInativo),
    });
    await m.repo.alterar('s1', _dados);
    final inativo = await m.repo.inativar('s1');
    expect(inativo.ativo, isFalse);
  });

  test('detalhar procura o serviço nas páginas da lista', () async {
    final m = _montar({
      'GET /servicos': RespostaFalsa(200, _pagina([_json], 1)),
    });
    expect((await m.repo.detalhar('s1')).codigo, 'SRV-001');
    await expectLater(
      m.repo.detalhar('outro'),
      throwsA(isA<ApiException>().having((e) => e.status, 'status', 404)),
    );
  });
}
