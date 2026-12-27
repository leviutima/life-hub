# Life Hub: seu dia

Primeiro pacote do hub pessoal: tarefas, hábitos, metas e a tela Hoje. Dinheiro, bolso (notas, listas, documentos) e revisão da semana vêm depois e usam a mesma base.

## Como fica o app

| Aba | O que tem |
|---|---|
| Hoje | Tarefas atrasadas e do dia, hábitos para marcar, meta em foco e o que já foi feito |
| Tarefas | Todas as tarefas, por data, com filtro por área |
| Metas | Objetivos com prazo e progresso |
| Mais | Hábitos, computador, servidor e conta |

O botão **+** aparece nas abas Hoje, Tarefas e Metas. Ele entende a frase: "pagar internet amanhã 9h #casa" vira uma tarefa com dia, hora e área.

## Sem conexão

- O celular guarda tudo num banco próprio e funciona sozinho. A tela nunca espera o servidor.
- Cada item tem a hora da última edição. Ao sincronizar, a edição mais nova vence, item por item.
- `POST /sync` envia as mudanças do celular e devolve as do servidor desde o último número recebido. Itens apagados viram uma marca, para sumirem também nos outros aparelhos.
- Se o banco do servidor voltar de um backup antigo, ele percebe que o celular está adiante e pede tudo de novo. Nada se perde.
- O servidor separa os dados pelo usuário do token. Sair da conta apaga os dados do celular.

## Regras

- **Repetição:** concluir uma tarefa que se repete guarda uma cópia feita e leva a tarefa para a próxima data depois de hoje. O dia 31 vira o último dia nos meses menores.
- **Hábito:** a sequência conta só os dias marcados para ele. O dia de hoje ainda aberto não quebra a sequência.
- **Meta pelas tarefas:** tarefas feitas sobre o total ligado a ela.
- **Meta por número:** valor atual sobre o alvo. Se a opção estiver ligada, cada tarefa concluída soma 1.
- **Lembretes:** agendados no próprio Android para os próximos 14 dias, refeitos a cada mudança e a cada abertura do app.

## Backup

O servidor guarda uma cópia por dia, criptografada com a mesma chave do backup do Gatehouse, e envia ao computador pelo Taildrop.
