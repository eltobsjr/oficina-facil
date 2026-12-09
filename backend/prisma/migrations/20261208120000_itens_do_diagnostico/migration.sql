-- Serviços e peças que o mecânico indica no diagnóstico (008, CA05).
CREATE TABLE "itens_diagnostico" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "diagnostico_id" UUID NOT NULL,
    "tipo" "tipo_item_enum" NOT NULL,
    "servico_id" UUID,
    "peca_id" UUID,
    "quantidade" INTEGER NOT NULL,

    CONSTRAINT "itens_diagnostico_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "itens_diagnostico_quantidade_positiva" CHECK ("quantidade" > 0),
    CONSTRAINT "itens_diagnostico_um_item" CHECK (
        ("tipo" = 'SERVICO' AND "servico_id" IS NOT NULL AND "peca_id" IS NULL)
        OR ("tipo" = 'PECA' AND "peca_id" IS NOT NULL AND "servico_id" IS NULL)
    )
);

CREATE INDEX "itens_diagnostico_diagnostico_id_idx" ON "itens_diagnostico"("diagnostico_id");

ALTER TABLE "itens_diagnostico" ADD CONSTRAINT "itens_diagnostico_diagnostico_id_fkey" FOREIGN KEY ("diagnostico_id") REFERENCES "diagnosticos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "itens_diagnostico" ADD CONSTRAINT "itens_diagnostico_servico_id_fkey" FOREIGN KEY ("servico_id") REFERENCES "servicos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "itens_diagnostico" ADD CONSTRAINT "itens_diagnostico_peca_id_fkey" FOREIGN KEY ("peca_id") REFERENCES "pecas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "itens_diagnostico" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "itens_diagnostico" FROM anon, authenticated;
