import { PaginacaoQuerySchema, paginaSchema } from '../../shared/paginacao.js';
import { UuidSchema, z } from '../../shared/openapi/zod.js';

const CodigoSchema = z.string().trim().min(1).max(30);
const DescricaoSchema = z.string().trim().min(2).max(200);
const PrecoSchema = z
  .number()
  .int()
  .positive()
  .openapi({ description: 'Preço de venda em centavos, maior que zero', example: 4590 });
const EstoqueMinimoSchema = z.number().int().min(0).max(1_000_000);

export const PecaSchema = z
  .object({
    id: UuidSchema,
    codigo: z.string(),
    descricao: z.string(),
    precoCentavos: z.number().int(),
    saldo: z.number().int().openapi({ description: 'Só muda por entrada, baixa ou estorno' }),
    estoqueMinimo: z.number().int(),
    abaixoDoMinimo: z.boolean().openapi({ description: 'Saldo menor que o estoque mínimo' }),
    ativo: z.boolean(),
  })
  .openapi('Peca');

export const ListaPecasSchema = paginaSchema(PecaSchema, 'ListaPecas');

export const ListaPecasQuerySchema = PaginacaoQuerySchema.extend({
  q: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional()
    .openapi({ description: 'Busca por código ou descrição (parte do texto)' }),
  abaixoDoMinimo: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional()
    .openapi({
      type: 'string',
      enum: ['true', 'false'],
      description: '`true` lista só as peças com saldo abaixo do estoque mínimo',
    }),
  ativo: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional()
    .openapi({
      type: 'string',
      enum: ['true', 'false'],
      description: 'Só para o almoxarife; os outros perfis sempre veem apenas as ativas',
    }),
});

export const CriarPecaSchema = z
  .object({
    codigo: CodigoSchema,
    descricao: DescricaoSchema,
    precoCentavos: PrecoSchema,
    estoqueMinimo: EstoqueMinimoSchema,
  })
  .strict()
  .openapi('CriarPeca', { description: 'A peça nasce com saldo zero; o saldo não é informado.' });

/** `strict`: mandar `saldo` (ou qualquer campo desconhecido) é 422, nunca altera o saldo (RN07). */
export const AlterarPecaSchema = z
  .object({
    codigo: CodigoSchema.optional(),
    descricao: DescricaoSchema.optional(),
    precoCentavos: PrecoSchema.optional(),
    estoqueMinimo: EstoqueMinimoSchema.optional(),
  })
  .strict()
  .refine((o) => Object.values(o).some((v) => v !== undefined), {
    message: 'Informe ao menos um campo para alterar',
  })
  .openapi('AlterarPeca', { description: 'Nunca aceita `saldo`: ele só muda por movimentação.' });

export const MovimentacaoSchema = z
  .object({
    id: UuidSchema,
    pecaId: UuidSchema,
    tipo: z.enum(['ENTRADA', 'BAIXA', 'ESTORNO']),
    quantidade: z.number().int(),
    custoUnitarioCentavos: z.number().int().nullable(),
    documentoOrigem: z.string().nullable(),
    osId: UuidSchema.nullable(),
    usuarioId: UuidSchema,
    criadoEm: z.string().openapi({ format: 'date-time' }),
  })
  .openapi('MovimentacaoEstoque');

export const ListaMovimentacoesSchema = paginaSchema(MovimentacaoSchema, 'ListaMovimentacoes');

export const EntradaSchema = z
  .object({
    quantidade: z.number().int().positive().max(1_000_000),
    custoUnitarioCentavos: z
      .number()
      .int()
      .min(0)
      .openapi({ description: 'Custo de cada unidade, em centavos' }),
    documentoOrigem: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .openapi({ description: 'Nota fiscal ou outro documento de origem' }),
  })
  .openapi('EntradaDeEstoque');

export const EntradaRespostaSchema = z
  .object({ peca: PecaSchema, movimentacao: MovimentacaoSchema })
  .openapi('EntradaRegistrada');
