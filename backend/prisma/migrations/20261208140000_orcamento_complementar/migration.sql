-- Orçamento complementar (012; decisão 003): a OS passa a ter o principal (numero 0) e complementos.
CREATE TYPE "situacao_complemento_enum" AS ENUM ('PEDIDO', 'APROVADO', 'RECUSADO');

ALTER TABLE "orcamentos"
  ADD COLUMN "numero" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "situacao" "situacao_complemento_enum",
  ADD COLUMN "pedido" TEXT,
  ADD CONSTRAINT "orcamentos_situacao_so_no_complemento" CHECK (("numero" = 0) = ("situacao" IS NULL));

DROP INDEX "orcamentos_os_id_key";
CREATE UNIQUE INDEX "orcamentos_os_id_numero_key" ON "orcamentos"("os_id", "numero");
-- Um complemento pendente por vez em cada OS.
CREATE UNIQUE INDEX "orcamentos_um_complemento_pendente" ON "orcamentos"("os_id") WHERE "situacao" = 'PEDIDO';
