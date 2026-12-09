import '../../domain/entities/execucao.dart';

extension SituacaoDoComplementoRotulo on SituacaoDoComplemento {
  String get rotulo => switch (this) {
    SituacaoDoComplemento.pedido => 'aguardando o cliente',
    SituacaoDoComplemento.aprovado => 'aprovado',
    SituacaoDoComplemento.recusado => 'recusado',
  };
}
