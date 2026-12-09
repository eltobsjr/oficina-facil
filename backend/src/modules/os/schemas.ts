import { DiaSchema } from '../../shared/periodo.js';
import { PaginacaoQuerySchema, paginaSchema } from '../../shared/paginacao.js';
import { IdParamSchema, UuidSchema, z } from '../../shared/openapi/zod.js';

const StatusSchema = z.enum([
  'ABERTA',
  'DIAGNOSTICADA',
  'AGUARDANDO_APROVACAO',
  'APROVADA',
  'EM_EXECUCAO',
  'CONCLUIDA',
  'ENTREGUE',
  'CANCELADA',
]);

const VeiculoDaOsSchema = z.object({
  id: UuidSchema,
  placa: z.string(),
  marca: z.string(),
  modelo: z.string(),
});

const ItemSchema = z.object({
  tipo: z.enum(['SERVICO', 'PECA']),
  id: UuidSchema.openapi({ description: 'Id do serviço ou da peça' }),
  quantidade: z.number().int().positive().max(9999),
});

const ItemComPrecoSchema = ItemSchema.extend({
  descricao: z.string(),
  valorUnitarioCentavos: z.number().int(),
});

const semRepetidos = (l: { tipo: string; id: string }[]) =>
  new Set(l.map((i) => `${i.tipo}:${i.id}`)).size === l.length;
const itemRepetido = { message: 'Item repetido: ajuste a quantidade' };

const OrcamentoSchema = z.object({
  itens: z.array(ItemComPrecoSchema),
  subtotalCentavos: z.number().int(),
  descontoCentavos: z.number().int(),
  totalCentavos: z.number().int(),
  autorizacao: z
    .object({
      status: z.enum(['PENDENTE', 'APROVADA', 'RECUSADA']),
      descontoSolicitadoCentavos: z.number().int(),
      descontoAutorizadoCentavos: z.number().int().nullable(),
    })
    .nullable()
    .optional(),
});

const resumo = {
  id: UuidSchema,
  numero: z.number().int(),
  status: StatusSchema,
  abertaEm: z.iso.datetime(),
  veiculo: VeiculoDaOsSchema,
};

export const OsResumoSchema = z
  .object({ ...resumo, cliente: z.object({ id: UuidSchema, nome: z.string() }) })
  .openapi('OrdemServicoResumo');

export const OsSchema = z
  .object({
    ...resumo,
    queixa: z.string(),
    quilometragemEntrada: z.number().int(),
    diagnostico: z
      .object({ texto: z.string(), finalizado: z.boolean(), itens: z.array(ItemComPrecoSchema) })
      .nullable(),
    orcamento: OrcamentoSchema.nullable(),
    complementos: z.array(
      OrcamentoSchema.extend({
        id: UuidSchema,
        numero: z.number().int(),
        situacao: z.enum(['PEDIDO', 'APROVADO', 'RECUSADO']),
        pedido: z.string(),
      }),
    ),
    observacoes: z.array(
      z.object({ texto: z.string(), autorNome: z.string(), criadoEm: z.string() }),
    ),
    totalAPagarCentavos: z.number().int(),
    pagamentos: z.array(
      z.object({
        forma: z.enum(['DINHEIRO', 'CARTAO', 'PIX']),
        valorCentavos: z.number().int(),
        criadoEm: z.string(),
      }),
    ),
    motivoCancelamento: z.string().nullable(),
    pecasAprovadas: z.array(
      z.object({
        pecaId: UuidSchema,
        descricao: z.string(),
        aprovada: z.number().int(),
        lancada: z.number().int(),
        valorUnitarioCentavos: z.number().int(),
      }),
    ),
    pecasUsadas: z.array(
      z.object({
        id: UuidSchema,
        pecaId: UuidSchema,
        descricao: z.string(),
        quantidade: z.number().int(),
        valorUnitarioCentavos: z.number().int(),
        mecanicoNome: z.string(),
        criadoEm: z.string(),
      }),
    ),
    cliente: z.object({
      id: UuidSchema,
      nome: z.string(),
      documento: z.string().optional().openapi({ description: 'Omitido para o mecânico' }),
      telefone: z.string().optional().openapi({ description: 'Omitido para o mecânico' }),
    }),
  })
  .openapi('OrdemServico');

export const ListaOsSchema = paginaSchema(OsResumoSchema, 'ListaOrdensServico');

export const ListaOsQuerySchema = PaginacaoQuerySchema.extend({
  numero: z.coerce.number().int().positive().max(2_000_000_000).optional(),
  cliente: z.string().trim().min(1).max(100).optional(),
  placa: z.string().trim().min(1).max(8).optional(),
  estado: z
    .enum([
      'ABERTA',
      'DIAGNOSTICADA',
      'AGUARDANDO_APROVACAO',
      'APROVADA',
      'EM_EXECUCAO',
      'CONCLUIDA',
      'ENTREGUE',
      'CANCELADA',
    ])
    .optional(),
  de: DiaSchema.optional(),
  ate: DiaSchema.optional(),
});

export const AbrirOsSchema = z
  .object({
    clienteId: UuidSchema,
    veiculoId: UuidSchema,
    queixa: z.string().trim().min(1, 'Descreva a queixa do cliente').max(2000),
    quilometragemEntrada: z
      .number()
      .int()
      .nonnegative()
      .openapi({ description: 'Quilometragem em km, inteiro' }),
  })
  .openapi('AbrirOrdemServico');

export const DiagnosticoSchema = z
  .object({
    texto: z.string().trim().min(1, 'Descreva o diagnóstico').max(4000),
    itens: z.array(ItemSchema).max(100).refine(semRepetidos, itemRepetido).optional(),
  })
  .openapi('Diagnostico');

export const MontarOrcamentoSchema = z
  .object({
    itens: z
      .array(ItemSchema)
      .min(1, 'Inclua ao menos um serviço ou peça')
      .max(100)
      .refine(semRepetidos, itemRepetido),
    descontoCentavos: z.number().int().nonnegative(),
  })
  .openapi('MontarOrcamento');

export const SolicitacaoSchema = z
  .object({
    id: UuidSchema,
    osId: UuidSchema,
    osNumero: z.number().int(),
    atendenteNome: z.string(),
    /** 0 = orçamento principal; 1 em diante = complemento. */
    complementoNumero: z.number().int(),
    status: z.enum(['PENDENTE', 'APROVADA', 'RECUSADA']),
    subtotalCentavos: z.number().int(),
    descontoSolicitadoCentavos: z.number().int(),
    descontoAutorizadoCentavos: z.number().int().nullable(),
    decidivel: z.boolean(),
    criadoEm: z.string(),
  })
  .openapi('SolicitacaoDeDesconto');

export const ListaSolicitacoesSchema = paginaSchema(SolicitacaoSchema, 'ListaSolicitacoes');

export const DecisaoSchema = z
  .object({
    aprovar: z.boolean(),
    descontoAutorizadoCentavos: z.number().int().positive().optional(),
  })
  .openapi('DecisaoDeDesconto');

export const RespostaDoClienteSchema = z
  .object({
    resultado: z.enum(['APROVADA', 'RECUSADA']),
    canal: z.enum(['BALCAO', 'TELEFONE']),
    /** Total que o atendente informou ao cliente. */
    totalCentavos: z.number().int().min(0),
    motivo: z.string().trim().min(1).max(500).optional(),
  })
  .refine((r) => r.resultado === 'APROVADA' || r.motivo !== undefined, {
    message: 'Informe o motivo da recusa',
    path: ['motivo'],
  })
  .openapi('RespostaDoCliente');

export const ObservacaoSchema = z
  .object({ texto: z.string().trim().min(1, 'Escreva a observação').max(2000) })
  .openapi('NovaObservacao');

export const PedirComplementoSchema = z
  .object({
    texto: z.string().trim().min(1, 'Descreva o que foi encontrado').max(2000),
    itens: MontarOrcamentoSchema.shape.itens,
  })
  .openapi('PedirComplemento');

export const ComplementoParamSchema = IdParamSchema.extend({ complementoId: UuidSchema });

export const LancarPecaSchema = z
  .object({ pecaId: UuidSchema, quantidade: z.number().int().positive().max(9999) })
  .openapi('LancarPeca');

export const PecaUsadaParamSchema = z.object({ id: UuidSchema, pecaUsadaId: UuidSchema });

export const EntregarSchema = z
  .object({
    pagamentos: z
      .array(
        z.object({
          forma: z.enum(['DINHEIRO', 'CARTAO', 'PIX']),
          valorCentavos: z.number().int().positive().max(2_000_000_000),
        }),
      )
      .max(10),
  })
  .openapi('Entregar');

export const CancelarSchema = z
  .object({
    motivo: z.string().trim().min(1, 'Informe o motivo').max(500),
    naoDevolver: z
      .array(z.object({ pecaUsadaId: UuidSchema, motivo: z.string().trim().min(1).max(500) }))
      .max(100)
      .default([]),
  })
  .openapi('Cancelar');

export const HistoricoSchema = z
  .object({
    itens: z.array(
      z.object({
        de: z.string().nullable(),
        para: z.string(),
        usuarioNome: z.string(),
        motivo: z.string().nullable(),
        criadoEm: z.string(),
      }),
    ),
  })
  .openapi('HistoricoDaOs');
