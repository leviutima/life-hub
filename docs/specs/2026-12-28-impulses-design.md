# Life Hub: impulsos

Um lugar para acompanhar e vencer impulsos que atrapalham. O app não conhece nenhum impulso em particular: nome, regra, motivo e alternativas são escritos por quem usa e ficam só no celular e no servidor da pessoa.

## Impulso

| Campo | Para que serve |
|---|---|
| Nome | Livre, pode ser uma sigla |
| Dias livres | Dias da semana em que ceder não conta como recaída. Nenhum dia marcado significa zero |
| Motivo | Frase da própria pessoa, mostrada na hora da vontade |
| No lugar | Lista do que fazer em vez de ceder |
| Custo por vez | Opcional, usado para estimar a economia |

## Na hora da vontade

1. **Estou com vontade**, na tela Hoje, abre a escolha do impulso.
2. Começa uma pausa de 10 minutos com o motivo e a lista. Se for dia livre, a tela avisa.
3. No fim, uma notificação pergunta "Como foi?", sem citar o impulso.
4. A pessoa marca **Passou** ou **Cedi**, antes ou depois do fim da pausa. Lugar e sentimento são opcionais.

Também dá para registrar depois algo que já aconteceu. A pausa é um registro sem resposta, então continua de onde estava se o app fechar.

## Jogo

| O que aconteceu | Pontos |
|---|---|
| Vontade vencida | 10, até 5 por dia |
| Dia confirmado dentro das regras | 5 |
| Recaída registrada | 2, até 5 por dia |

- **Recaída não tira pontos já ganhos em outros dias.** O dia da recaída só deixa de valer os 5 do dia.
- **O dia precisa ser confirmado**, até 3 dias depois. Se contasse sozinho, esconder uma recaída valeria mais que registrar.
- **Ceder num dia livre** não é recaída e não vale pontos. A regra do dia fica guardada no registro, então mudar os dias livres não muda o passado.
- **Nível:** um só para todos os impulsos. Passar do nível `n` pede `50 × n` pontos.
- **Desafio da semana**, de segunda a domingo: uma recaída a menos que na semana anterior. Sem nada registrado na semana anterior, o desafio é vencer 3 vontades.
- **Medalhas:** primeira vontade vencida, 10, 50 e 100 vencidas, 7 dias confirmados seguidos e "Voltei", para a primeira vontade vencida depois de uma recaída.
- **Prêmios:** cadastrados pela pessoa, cada um com o nível que o libera.

Não há prêmio surpresa, contagem que volta a zero nem perda de nível por recaída.

## O que a tela do impulso mostra

- Vontades vencidas, recaídas nas últimas 4 semanas e economia estimada (vencidas × custo por vez).
- Com 5 registros ou mais: o período do dia, o lugar e o sentimento mais comuns.

## Dados

Quatro tipos novos de registro, na mesma sincronização das tarefas: `impulse`, `impulse_entry`, `impulse_day` e `reward`. Pontos, nível, desafio e medalhas são sempre calculados a partir deles, nunca guardados.

O servidor precisa conhecer os tipos novos antes do app. Se o app chegar primeiro, os registros ficam no celular e são enviados depois.

A mudança não pede APK novo.

## Fora desta versão

Ligar a economia a uma meta e bloquear sites. O bloqueio é configuração do aparelho e da rede, não do app.
