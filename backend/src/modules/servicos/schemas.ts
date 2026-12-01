import { PaginacaoQuerySchema, paginaSchema } from '../../shared/paginacao.js';
import { UuidSchema, z } from '../../shared/openapi/zod.js';

const CodigoSchema = z.string().trim().min(1).max(30);
const DescricaoSchema = z.string().trim().min(2).max(200);
const ValorSchema = z
  .number()
  .int()
  .positive()
  .openapi({ description: 'Valor da mão de obra em centavos, maior que zero', example: 15000 });
const TempoSchema = z
  .number()
  .int()
  .positive()
  .openapi({ description: 'Tempo estimado em minutos, maior que zero', example: 60 });

export const ServicoSchema = z
  .object({
    id: UuidSchema,
    codigo: z.string(),
    descricao: z.string(),
    valorCentavos: z.number().int(),
    tempoEstimadoMin: z.number().int(),
    ativo: z.boolean(),
  })
  .openapi('Servico');

export const ListaServicosSchema = paginaSchema(ServicoSchema, 'ListaServicos');

export const ListaServicosQuerySchema = PaginacaoQuerySchema.extend({
  q: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional()
    .openapi({ description: 'Busca por código ou descrição (parte do texto)' }),
  ativo: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional()
    .openapi({
      type: 'string',
      enum: ['true', 'false'],
      description: 'Só para o gerente; o atendente sempre vê apenas os ativos',
    }),
});

export const CriarServicoSchema = z
  .object({
    codigo: CodigoSchema,
    descricao: DescricaoSchema,
    valorCentavos: ValorSchema,
    tempoEstimadoMin: TempoSchema,
  })
  .openapi('CriarServico');

export const AlterarServicoSchema = z
  .object({
    codigo: CodigoSchema.optional(),
    descricao: DescricaoSchema.optional(),
    valorCentavos: ValorSchema.optional(),
    tempoEstimadoMin: TempoSchema.optional(),
  })
  .refine((o) => Object.values(o).some((v) => v !== undefined), {
    message: 'Informe ao menos um campo para alterar',
  })
  .openapi('AlterarServico');
