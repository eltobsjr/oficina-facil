import { PaginacaoQuerySchema, paginaSchema } from '../../shared/paginacao.js';
import { UuidSchema, z } from '../../shared/openapi/zod.js';

export const AvisoSchema = z
  .object({
    id: UuidSchema,
    tipo: z.enum([
      'OS_CONCLUIDA',
      'SALDO_INSUFICIENTE',
      'DESCONTO_PENDENTE',
      'DESCONTO_DECIDIDO',
      'COMPLEMENTO_PEDIDO',
    ]),
    osId: UuidSchema.nullable(),
    osNumero: z.number().int().nullable(),
    lido: z.boolean(),
    criadoEm: z.string(),
  })
  .openapi('Aviso');

export const ListaAvisosQuerySchema = PaginacaoQuerySchema;
export const ListaAvisosSchema = paginaSchema(AvisoSchema, 'ListaAvisos');
