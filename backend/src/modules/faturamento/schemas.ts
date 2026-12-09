import { z } from '../../shared/openapi/zod.js';
import { DiaSchema } from '../../shared/periodo.js';

export const FaturamentoQuerySchema = z
  .object({ de: DiaSchema, ate: DiaSchema })
  .refine((p) => p.de <= p.ate, {
    message: 'A data inicial precisa ser anterior à final',
    path: ['ate'],
  });

const Grupo = z.object({ nome: z.string(), totalCentavos: z.number().int() });

export const FaturamentoSchema = z
  .object({
    totalCentavos: z.number().int(),
    quantidade: z.number().int(),
    ticketMedioCentavos: z.number().int(),
    porForma: z.array(Grupo),
    porMecanico: z.array(Grupo),
    porServico: z.array(Grupo),
    ordens: z.array(
      z.object({
        id: z.uuid(),
        numero: z.number().int(),
        clienteNome: z.string(),
        totalCentavos: z.number().int(),
        entregueEm: z.string(),
      }),
    ),
  })
  .openapi('Faturamento');
