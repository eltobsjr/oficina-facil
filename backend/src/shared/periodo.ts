/** Período em dias do calendário de São Paulo, usado na consulta de OS e no faturamento (R29). */

import { z } from './openapi/zod.js';

export const DiaSchema = z.iso.date().openapi({ example: '2026-12-09' });

// O Brasil não tem horário de verão desde 2019: o fuso de São Paulo é fixo em -03:00.
const meiaNoite = (dia: string) => new Date(`${dia}T00:00:00-03:00`);

/** Intervalo `[de, ate]` inclusivo nos dois dias, como `gte`/`lt` do banco. */
export function intervalo(de?: string, ate?: string): { gte?: Date; lt?: Date } {
  return {
    ...(de ? { gte: meiaNoite(de) } : {}),
    ...(ate ? { lt: new Date(meiaNoite(ate).getTime() + 24 * 60 * 60 * 1000) } : {}),
  };
}
