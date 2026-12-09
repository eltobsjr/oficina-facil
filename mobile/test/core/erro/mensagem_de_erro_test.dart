import 'package:flutter_test/flutter_test.dart';
import 'package:oficina_facil/core/erro/mensagem_de_erro.dart';
import 'package:oficina_facil/core/network/api_exception.dart';

String _de(String codigo) => mensagemDeErro(
  ApiException(status: 409, codigo: codigo, mensagem: 'Motivo da API'),
);

void main() {
  test('conflitos do orçamento mostram o motivo vindo da API', () {
    for (final codigo in [
      'orcamento_alterado',
      'item_inativo',
      'desconto_maior_que_subtotal',
      'orcamento_vazio',
      'valor_alto_demais',
      'complemento_pendente',
      'complemento_ja_respondido',
      'veiculo_com_os_ativa',
    ]) {
      expect(_de(codigo), 'Motivo da API', reason: codigo);
    }
  });

  test('estado inválido não expõe o nome interno do estado', () {
    expect(_de('estado_invalido'), contains('mudou de estado'));
  });
}
