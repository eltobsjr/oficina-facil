---
tipo: nota
data: 2026-11-10
---

# Diagramas por semana

Um diagrama por arquivo, em Mermaid, cada um com **notação, legenda, explicação e o que não aparece**. Modelo: o repositório de referência ToolRent. Tipos usados, do livro *Engenharia de Software Moderna* (cap. 4): **pacotes, classes, sequência e atividades**. A semana segue o [[Roadmap]].

O diagrama de implementação (onde cada parte roda) foi retirado: não está no conjunto do livro, e o essencial dele está no diagrama de pacotes do sistema (as setas grossas são a rede).

| Semana | O que foi feito | Pacotes | Classes | Sequência | Atividades |
|---|---|---|---|---|---|
| S1 | Fundação e backend de usuários | [[diagramas/S1/Pacotes]] | n/a (o backend é feito de funções) | ver features | n/a |
| S2 | Login, sessão e usuários no app | [[diagramas/S2/Pacotes]] | [[diagramas/S2/Classes]] | [[diagramas/S2/Sequência login]], [[diagramas/S2/Sequência usuários]] | [[diagramas/S2/Atividades login]] |
| S3 | Clientes e veículos | [[diagramas/S3/Pacotes]] | [[diagramas/S3/Classes]] | [[diagramas/S3/Sequência clientes]], [[diagramas/S3/Sequência veículos]] | n/a |
| S5 | Serviços, peças e entrada no estoque (cobre também o que o plano previa para a S4) | [[diagramas/S5/Pacotes]] | [[diagramas/S5/Classes]] | [[diagramas/S5/Sequência serviços]], [[diagramas/S5/Sequência entrada no estoque]] | n/a |
| S6 | Abrir OS, bloqueios e reativação de cadastros | [[diagramas/S6/Pacotes]] | [[diagramas/S6/Classes]] | [[diagramas/S6/Sequência abrir OS]] | n/a |
| S7 | Diagnóstico e orçamento | [[diagramas/S7/Pacotes]] | [[diagramas/S7/Classes]] | [[diagramas/S7/Sequência diagnóstico e orçamento]] | n/a |
| S8 | Desconto e avisos | [[diagramas/S8/Pacotes]] | [[diagramas/S8/Classes]] | [[diagramas/S8/Sequência autorização de desconto]] | n/a |
| S10 | Aprovação do cliente, execução e complemento | [[diagramas/S10/Pacotes]] | [[diagramas/S10/Classes]] | [[diagramas/S10/Sequência aprovação e complemento]] | n/a |
| S11 | Peças usadas | [[diagramas/S11/Pacotes]] | [[diagramas/S11/Classes]] | [[diagramas/S11/Sequência peças usadas]] | n/a |
| S12 | Concluir, entregar e cancelar (cobre a S13) | [[diagramas/S12/Pacotes]] | [[diagramas/S12/Classes]] | [[diagramas/S12/Sequência concluir, entregar e cancelar]] | n/a |
| S14 | Consulta e faturamento | [[diagramas/S14/Pacotes]] | [[diagramas/S14/Classes]] | [[diagramas/S14/Sequência consulta e faturamento]] | n/a |

A S15 ganha a pasta quando começar. A S4 não teve pasta (feita junto com a S5) nem a S9 (revisão, sem feature nova) nem a S13 (junto com a S12). Camadas e pastas do app: [[Diagramas]] em `arquitetura/`.
