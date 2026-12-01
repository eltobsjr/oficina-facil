---
tipo: nota
data: 2026-12-01
---

# S5 · Diagrama de classes de peças e estoque

Features [[004 - Gerir peças]] e [[018 - Dar entrada no estoque]]. Tipo: **classes**. Mostra as entidades do app (domínio) e o contrato do repositório.

```mermaid
classDiagram
  class Peca {
    +String id
    +String codigo
    +String descricao
    +int precoCentavos
    +int saldo
    +int estoqueMinimo
    +bool abaixoDoMinimo
    +bool ativo
  }
  class Movimentacao {
    +String id
    +TipoDeMovimentacao tipo
    +int quantidade
    +int custoUnitarioCentavos
    +String documentoOrigem
    +DateTime criadoEm
  }
  class DadosDaPeca {
    +String codigo
    +String descricao
    +int precoCentavos
    +int estoqueMinimo
  }
  class DadosDaEntrada {
    +int quantidade
    +int custoUnitarioCentavos
    +String documentoOrigem
  }
  class PecasRepository {
    <<interface>>
    +listar(busca, pagina, somenteAbaixoDoMinimo)
    +criar(DadosDaPeca)
    +alterar(id, DadosDaPeca)
    +inativar(id)
    +registrarEntrada(id, DadosDaEntrada)
    +movimentacoes(id, pagina)
  }
  class PecasRepositoryApi
  PecasRepository <|.. PecasRepositoryApi
  PecasRepository ..> Peca
  PecasRepository ..> Movimentacao
  PecasRepository ..> DadosDaPeca
  PecasRepository ..> DadosDaEntrada
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa | Uma classe; `<<interface>>` é um contrato |
| Seta tracejada com triângulo | A classe da direita implementa o contrato |
| Seta tracejada simples | Usa ou devolve |
| `+` | Atributo ou método público |

## O que o diagrama diz

- `DadosDaPeca` **não tem `saldo`**: não há como o app tentar editá-lo. O saldo só chega pronto, dentro de `Peca`.
- Todo valor em dinheiro é `int` em centavos.
- `PecasRepositoryApi` é a única classe que fala com a API; as telas só conhecem o contrato.

## O que **não** aparece

No backend, o módulo é feito de funções (rotas, serviço e repositório), sem classes; por isso o diagrama é só do app.
