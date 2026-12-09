-- Cada resposta do cliente diz a qual orçamento se refere (principal ou complemento).
ALTER TABLE "aprovacoes" ADD COLUMN "orcamento_id" uuid;

ALTER TABLE "aprovacoes" ALTER COLUMN "orcamento_id" SET NOT NULL;

ALTER TABLE "aprovacoes" ADD CONSTRAINT "aprovacoes_orcamento_id_fkey"
  FOREIGN KEY ("orcamento_id") REFERENCES "orcamentos" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
