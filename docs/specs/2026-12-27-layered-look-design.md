# Life Hub: visual em camadas

O app estava sem hierarquia: tudo tinha o mesmo tamanho e o mesmo fundo. Agora cada assunto fica num bloco que se destaca de um fundo mais escuro. A mudança é só visual e chega ao celular como atualização comum, sem APK novo.

## Camadas

| Cor do tema | Onde aparece |
|---|---|
| `background` | Fundo da tela e da folha do botão **+** |
| `card` | Blocos, barra de abas, campos e opções |
| `subtle` e `subtleHover` | Avisos, botões secundários, fundo dos ícones e trilhas de progresso |

- No tema claro, os blocos têm uma sombra leve. No escuro, a diferença de cor já separa as camadas.
- Tudo continua em preto e branco. As cores de texto mantêm contraste de pelo menos 4,5 para 1.
- Cantos: 18 nos blocos e no botão **+**, 12 nos botões, campos e avisos, 6 nas etiquetas.

## Telas

- **Hoje:** começa com um círculo do que já foi feito, contando tarefas e hábitos, e o próximo horário marcado. As atrasadas vêm primeiro no bloco de tarefas. Os hábitos mostram só os últimos 7 dias; a sequência fica na lista de hábitos e dentro de cada um.
- **Tarefas:** um bloco por data, com dia e hora alinhados à direita.
- **Metas:** a porcentagem em destaque em cada meta.
- **Mais:** computador e servidor num bloco, hábitos e conta em outro.
- **Edição de tarefa, hábito e meta:** os campos ficam agrupados em blocos por assunto.

## Componentes

- `Section` é um bloco com título e linhas separadas por um traço. `Rows` faz só as linhas.
- `Ring` é o círculo de progresso.
- `summarizeDay` calcula o resumo do dia e tem testes próprios.
