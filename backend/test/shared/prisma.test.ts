import { describe, expect, it, vi } from 'vitest';

const opcoes = vi.hoisted(() => [] as unknown[]);

vi.mock('../../src/generated/prisma/client.js', () => ({
  PrismaClient: class {
    constructor(recebidas: unknown) {
      opcoes.push(recebidas);
    }
  },
}));

const { prisma } = await import('../../src/shared/db/prisma.js');

describe('cliente do banco', () => {
  // Com a API longe do banco, salvar o orçamento passava dos 5 s padrão do Prisma e dava 500.
  it('dá às transações mais que os 5 s padrão, sem passar do que o app espera', () => {
    prisma();

    expect(opcoes).toEqual([
      expect.objectContaining({ transactionOptions: { maxWait: 5_000, timeout: 15_000 } }),
    ]);
  });
});
