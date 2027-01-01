# Argos dentro do Life Hub: desenho

## Objetivo

Conversar com o Argos sem sair do Life Hub, por voz ou texto, e ver o resultado na hora nas listas do app.

## Na tela

- Uma bolinha no canto inferior esquerdo de Início, Casa e Perfil abre uma folha por cima da tela. O botão de adicionar continua à direita.
- A folha tem a esfera, a conversa do momento e a barra para falar ou escrever. Os momentos da gravação são os mesmos do app do Argos.
- A conversa é uma só, guardada no servidor do Argos. O que se diz aqui aparece lá, e o contrário também.
- Fechar a folha cancela a gravação e para a fala.
- A bolinha só aparece para quem pode controlar a casa e quando o endereço do Argos está configurado.

## Ligação

- O app chama o Argos direto, com a sessão já aberta no Life Hub. Não há outro login.
- O Argos aceita essa conta pelo emissor, pelo client `life-hub-app` e pelo identificador da pessoa, em `ASSISTANT_OWNERS`.
- O endereço vai dentro do APK (`EXPO_PUBLIC_ASSISTANT_URL`) e, nas atualizações, vem de `LIFEHUB_ASSISTANT_URL`, que o backend já usa. Sem ele, o app funciona como antes.
- Ao abrir a folha, o app envia o que ainda não foi sincronizado, para o Argos ver o estado atual. Depois de cada resposta, sincroniza de novo e refaz as consultas da casa.
- Sem conexão, só a folha avisa. Tarefas, hábitos e metas continuam funcionando no celular.

## Habilidades novas

| Habilidade | Exemplo | Regra |
|---|---|---|
| Editar tarefa | "muda o nome da tarefa mercado para feira" | Muda o nome ou o horário e pode desfazer |
| Apagar tarefa | "apaga a tarefa mercado" | Mostra qual é, espera o toque e ainda pode desfazer |
| Criar hábito | "cria o hábito de ler todo dia às 21h" | Lê os dias da semana da frase. Sem dias, vale todo dia |
| Somar na meta | "soma 200 na meta viagem" | Só em metas com número |
| Atualizar a meta | "a meta viagem está em 1500" | Só em metas com número |

Uma meta medida por tarefas não muda por aqui: ela anda quando as tarefas são concluídas.

## Código repetido

A conversa, a voz e a esfera são copiadas do app do Argos, com o visual do Life Hub. São dois apps e um pacote publicado só para eles custaria mais do que a cópia. Se um terceiro lugar em React Native aparecer, o pacote passa a valer a pena.

## Parte nativa

O microfone e a esfera são nativos. A versão sobe para 0.4.0 e exige instalar um APK uma vez, oferecido pelo próprio app.

## Fora desta entrega

Automações criadas pelo dono, que vêm em seguida, e sugestões de rotina, que dependem de semanas de histórico.
