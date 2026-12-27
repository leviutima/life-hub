# Life Hub: desenho da primeira versão

## Objetivo

Pelo celular (Android), dentro da rede privada do Tailscale:

1. Ligar, desligar e reiniciar o computador de casa.
2. Acompanhar o servidor: processador, memória, disco, temperatura, bateria, último backup e aplicações no ar.
3. Entrar numa tela do próprio app, sem abrir o navegador, com a conta do Gatehouse.

Tarefas, hábitos, rotina e finanças ficam para versões seguintes, assim como iPhone e acesso pela internet aberta.

## Partes

| Pasta | O que é |
|---|---|
| `app/` | Expo, Feature-Sliced Design, TanStack Query, zod |
| `backend/` | NestJS nos padrões do Gatehouse (`domain`, `application`, `infrastructure`, `presentation`), Prisma e PostgreSQL próprio |
| `agents/server/` | Serviço no notebook: mede o servidor e envia o pacote que liga o computador |
| `agents/pc/` | Tarefa do Windows: avisa que o computador está ligado e executa desligar e reiniciar |
| `deploy/` | Mesmo esquema do Gatehouse: imagens pelo GitHub, troca sem queda, backup e alerta |

Os agentes ficam fora do container do backend. Assim o backend não precisa de acesso ao Docker nem à rede do notebook.

## Login

- O app usa o client público `life-hub-app` do realm `life-hub`, com `nativeLogin` ligado.
- O app envia usuário, senha e código de verificação direto ao Gatehouse e recebe um código, trocado por tokens com PKCE. O backend do Life Hub nunca recebe a senha.
- O refresh token fica no armazenamento seguro do Android. O access token fica só na memória.
- Se o Gatehouse responder `redirect_to_web`, o app explica que falta terminar o cadastro pelo navegador.
- O backend confere a assinatura, o emissor e o client de cada token.
- Ver o servidor exige estar logado. Ligar, desligar e reiniciar exige também a role `admin-hub`.

## Comandos

1. O app pede a ação e o backend grava o comando com validade de 60 segundos.
2. O agente certo busca o comando por uma conexão que ele mesmo abre. Nenhuma porta é aberta no computador.
3. O agente responde que executou, ou o comando vence.

Regras:

- Um comando vencido nunca é executado. Um "desligar" antigo não pode valer quando o computador voltar.
- Cada comando é entregue uma única vez.
- O app pede confirmação para desligar e reiniciar, e o Windows avisa 30 segundos antes. Nesse tempo dá para cancelar pelo app.
- Ligar é um pacote Wake-on-LAN enviado pelo notebook. O app só mostra "ligado" quando o agente do computador der sinal.
- Cada agente tem seu próprio client confidencial no Gatehouse e só acessa o que é dele.
- Toda ação fica registrada com quem pediu, quando e o resultado.

## Monitoramento

- O agente do servidor envia uma medição a cada 5 segundos. O backend guarda a última e um resumo por minuto das últimas 24 horas.
- Sem medição há 30 segundos, o app mostra os dados como antigos, com a hora da última.
- Se o app não alcança o servidor, ele diz isso e lembra de conferir o Tailscale.

## Visual

Os componentes do `@leviutima/ds` são refeitos para React Native em `app/src/shared/ui`, com os mesmos nomes, variantes e fonte. As cores e os blocos seguem o [visual em camadas](2026-12-27-layered-look-design.md).

## Testes

- Backend: unidade para as regras de comando (validade, entrega única, permissão) e ponta a ponta com banco de teste.
- App: unidade para sessão, renovação de token e estados da tela.
- Agentes: modo de simulação, que registra a ação sem desligar nada.
- No aparelho: login, ligar, desligar, cancelar e perda de conexão.

## Riscos a confirmar no aparelho

- A BIOS precisa permitir ligar pela rede com o computador totalmente desligado. O Windows e a placa de rede já estão prontos.
- Se faltar energia, a placa-mãe pode perder o estado de espera até o computador ser ligado uma vez no botão.
- Se o notebook estiver desligado, o app não funciona.

## Ordem

1. Login nativo no Gatehouse.
2. Backend com login e comandos.
3. Agentes, com o teste real de ligar e desligar.
4. App: login, computador e servidor.
5. Publicação no notebook e APK.
