# Life Hub

**O dia e a casa no mesmo app.** Tarefas, hábitos, metas e livros que funcionam sem internet, e o computador e o servidor de casa ao alcance do celular.

<table>
<tr>
<td width="25%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/today-dark.png">
  <img src="docs/images/today-light.png" alt="Tela Hoje com tarefas, rotina e metas">
</picture>

**Hoje**: o que fazer agora e o que vem depois

</td>
<td width="25%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/house-dark.png">
  <img src="docs/images/house-light.png" alt="Tela Casa com o computador ligado e as medidas do servidor">
</picture>

**Casa**: ligar, desligar e acompanhar

</td>
<td width="25%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/books-dark.png">
  <img src="docs/images/books-light.png" alt="Estante com livros em leitura, na fila e lidos">
</picture>

**Livros**: a estante, ligada ao leitor

</td>
<td width="25%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/argos-dark.png">
  <img src="docs/images/argos-light.png" alt="Painel do Argos depois de criar uma tarefa por voz">
</picture>

**Argos**: pedir falando, sem sair do app

</td>
</tr>
</table>

[Arquitetura](#arquitetura) · [Como se conecta](#como-se-conecta) · [Rodar](#rodar) · [Repositório](#repositório)

## O que ele faz

- **Tarefas** com repetição, lembrete e adição por frase: "pagar internet amanhã 9h #casa" vira dia, hora e área.
- **Rotina e hábitos** na ordem do dia, com "pulei", motivo e folga.
- **Metas** por número, por tarefas concluídas ou por livros lidos.
- **Impulsos**: uma pausa de 10 minutos na hora da vontade, com registro e pontos.
- **Livros**: envia um EPUB, acompanha o progresso e sincroniza com leitores que usam CrossPoint.
- **Casa**: liga, desliga e reinicia o computador, e mostra processador, memória, disco, backup e aplicações do servidor.
- **Atualização sozinha**: o código novo chega assinado do próprio servidor.

## Arquitetura

```mermaid
flowchart LR
  subgraph celular[Celular]
    tela[Telas] <--> local[(SQLite)]
  end
  subgraph servidor[Servidor]
    backend[Backend] <--> banco[(PostgreSQL)]
    agente[Agente do servidor]
  end
  subgraph computador[Computador]
    agentepc[Agente do Windows]
  end
  local <-->|sincroniza quando dá| backend
  agente -->|medidas| backend
  agentepc -->|pergunta se há comando| backend
  agente -->|Wake-on-LAN| computador
```

| Decisão | Por quê |
|---|---|
| **O celular é a primeira cópia** | A tela lê e grava no SQLite, então nada espera a rede. Na volta da conexão, a edição mais nova de cada item vence |
| **Um formato só de registro** | Tarefa, hábito, meta e livro passam pelo mesmo `POST /sync`. Um assunto novo não pede outra rota nem outra tabela |
| **Os agentes ligam para o backend** | O computador não abre nenhuma porta. Ele pergunta se há algo a fazer e recebe cada comando uma vez só |
| **Comandos valem 60 segundos** | Um "desligar" antigo nunca é executado quando o computador volta |
| **Agentes fora do container** | O backend não precisa de acesso ao Docker nem à rede da máquina |
| **Login do Gatehouse** | O app fala direto com ele. O backend do Life Hub nunca recebe a senha, só confere o token |
| **Rede privada** | O acesso é pelo Tailscale. A exceção é o leitor de livros, que alcança só o catálogo e o progresso, pela rede de casa |
| **Atualização assinada** | O app só aceita código assinado pela chave do dono, que fica fora do repositório |

O backend segue as camadas do Gatehouse (`domain`, `application`, `infrastructure` e `presentation`), e o app usa Feature-Sliced Design. As decisões de cada parte estão em [docs/specs](docs/specs).

## Como se conecta

```mermaid
flowchart LR
  subgraph celular[Celular]
    hubapp[App Life Hub]
    argosapp[App Argos]
  end
  subgraph servidor[Servidor de casa]
    gate[Gatehouse<br/>contas e tokens]
    hub[Life Hub<br/>o dia, os livros e a casa]
    argos[Argos<br/>histórico e conversa]
  end
  pc[Computador]
  leitor[Leitor de livros]

  celular -->|login| gate
  celular -->|conversa| argos
  hubapp -->|dados e comandos| hub
  gate -->|auditoria, sem nomes| argos
  hub -->|o que aconteceu| argos
  argos -->|pedidos| hub
  pc -->|busca comandos| hub
  leitor -->|livros e progresso| hub

  classDef aqui stroke-width:4px
  class hub aqui
```

| Projeto | Papel no conjunto |
|---|---|
| [Gatehouse](https://github.com/leviutima/gatehouse) | Guarda as contas e emite os tokens que os outros conferem |
| **Life Hub** (este) | Guarda tarefas, hábitos, metas e livros, e comanda o computador |
| [Argos](https://github.com/leviutima/assistant) | Recebe o que acontece nos outros, avisa e executa pedidos |
| [Design System](https://github.com/leviutima/Design-System) | Dá a aparência: componentes prontos para a web e o modelo dos apps |

- **Com o Gatehouse:** o realm `life-hub` tem um client público para o app e um confidencial para cada agente. Mandar no computador exige a role `admin-hub`.
- **Com o Argos:** o Life Hub conta o que aconteceu e oferece habilidades, como criar tarefa ou desligar o computador. Se o Argos sair do ar, tudo continua funcionando e o histórico é enviado depois. Os impulsos nunca são enviados.
- **Com o Design System:** os componentes são refeitos em React Native, com os mesmos nomes, variantes e fonte.
- **Com o leitor:** um catálogo OPDS entrega os livros, e o progresso volta no formato do KOReader.

## Rodar

Requer Node.js 24, Docker e um Gatehouse com o realm `life-hub` e o client público `life-hub-app`, com login nativo ligado.

```sh
cd backend
npm install
cp .env.example .env
npm run db:up
npm run db:deploy
npm run start:dev
```

O backend sobe em http://localhost:9100. O `.env.example` explica cada variável.

```sh
cd app
npm install
cp .env.example .env.local
npm run android
```

Para testar, rode `npm test` em cada pasta e `npm run test:e2e` no backend.

## Repositório

| Pasta | Conteúdo |
|---|---|
| [`app`](app/README.md) | O aplicativo Android (Expo, React Native) |
| `backend` | A API (NestJS, Prisma, PostgreSQL) |
| `agents` | Os programas que rodam no servidor (Python) e no computador (PowerShell) |
| [`deploy`](deploy/README.md) | A instalação, a troca de versão sem parada e o backup |
| [`docs/specs`](docs/specs) | O desenho de cada parte, com as decisões |

As mudanças seguem o caminho `feature → develop → staging → main`, sempre por pull request.

## Licença

O Life Hub usa a [licença MIT](LICENSE).
