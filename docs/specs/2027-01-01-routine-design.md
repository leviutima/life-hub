# Life Hub: rotina

Os hábitos do dia passam a aparecer na ordem em que acontecem, com o que é agora e o que vem depois. Cada marcação conta ao assistente o que foi feito, o que foi pulado e por quê.

## O que muda no app

### Início

O bloco **Rotina** entra no lugar de Hábitos. No dia de hoje ele mostra só:

- **Agora:** o último item que já começou e ainda não foi marcado.
- **Depois:** o próximo item com hora.
- Os itens sem hora que ainda estão abertos.
- Quantos itens de antes ficaram sem marcar, se houver.

Em outro dia da semana, mostra todos os itens daquele dia. **Ver tudo** abre a tela Rotina.

### Tela Rotina

O dia inteiro em blocos, decididos pela hora de cada hábito:

| Bloco | Hora |
|---|---|
| Manhã | Até 8h59 |
| Durante o dia | De 9h a 17h59 |
| Noite | A partir das 18h |
| A qualquer hora | Sem hora |

A folga do dia fica no topo. No fim, há o caminho para a lista completa de hábitos.

### Feito, pulei e folga

- **Feito** é a caixa de marcar, como antes.
- **Pulei** pede um motivo: cansaço, sem tempo, imprevisto ou não quis. Dá para desfazer. Pular quebra a sequência.
- **Folga** vale para o dia inteiro: cala os lembretes dos hábitos e não quebra a sequência. Tarefas com lembrete continuam avisando. O **Pulei** some nesse dia, porque não há o que pular.
- Um hábito está feito ou pulado, nunca os dois. Se os dois chegarem de lugares diferentes, vale o feito.
- Em um dia que ainda não chegou, dá para marcar folga, mas não feito nem pulei.

## Dados

Nenhum hábito precisa ser cadastrado de novo. São dois tipos novos de registro, sem mudança no banco:

| Tipo | Identificador | Dados |
|---|---|---|
| `habit_skip` | `{hábito}:{dia}` | `habitId`, `day`, `reason` (`tired`, `no_time`, `unexpected`, `unwilling`) |
| `day_off` | `{dia}` | `day` |

Um app antigo guarda os registros que não conhece e não os mostra.

## O que o assistente recebe

`habit.skipped`, `habit.unskipped`, `day_off.marked` e `day_off.unmarked`, além do que já recebia. O momento do evento é a hora em que o dono marcou, que pode ser depois de ter feito. A hora planejada vem do próprio hábito.

Nas respostas sobre o dia, um hábito pulado não conta como pendente, e em dia de folga os hábitos não aparecem.

## Fica para depois

- Pedidos novos ao assistente: o que fazer agora, pular, marcar folga e resumo da semana.
- Sugestões de horário, que dependem de semanas de histórico.
