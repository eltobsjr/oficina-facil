---
tipo: nota
data: 2026-12-08
---

# S6 · Diagrama de classes da ordem de serviço

Feature [[007 - Abrir OS]]. Tipo: **classes**. Entidades do app e o contrato do repositório.

```mermaid
classDiagram
  class OrdemServico {
    +String id
    +int numero
    +StatusOrdemServico status
    +DateTime abertaEm
    +String clienteNome
    +String placa
    +String marca
    +String modelo
    +String queixa
    +int quilometragemEntrada
    +String clienteDocumento
    +String clienteTelefone
  }
  class DadosDaAbertura {
    +String clienteId
    +String veiculoId
    +String queixa
    +int quilometragemEntrada
  }
  class OsAtivaException {
    +String id
    +int numero
  }
  class StatusOrdemServico {
    <<enumeration>>
    aberta
    diagnosticada
    aguardandoAprovacao
    aprovada
    emExecucao
    concluida
    entregue
    cancelada
  }
  class OsRepository {
    <<interface>>
    +listar(pagina)
    +detalhar(id)
    +abrir(DadosDaAbertura)
  }
  class OsRepositoryApi
  OsRepository <|.. OsRepositoryApi
  OsRepository ..> OrdemServico
  OsRepository ..> DadosDaAbertura
  OsRepository ..> OsAtivaException
  OrdemServico --> StatusOrdemServico
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa | Uma classe; `<<interface>>` é um contrato |
| Seta tracejada com triângulo | A classe implementa o contrato |
| Seta tracejada simples | Usa, devolve ou lança |
| `+` | Atributo público |

## O que o diagrama diz

Documento e telefone do cliente podem faltar: a API não os envia ao mecânico.

## O que **não** aparece

O backend, que é feito de funções, sem classes.
