# Life Hub: leitor de livros

Liga um leitor com CrossPoint à estante: ele baixa os livros do Life Hub e devolve até onde a leitura chegou. É a segunda das quatro etapas de `2027-01-01-books-design.md`. O sistema do leitor não é alterado, só configurado.

## Conectar

1. No leitor, a pessoa abre Transferência e entra na rede de casa. A tela mostra o endereço dele.
2. No Life Hub, em Livros, ela toca em Conectar leitor e escreve esse endereço.
3. O servidor cria uma senha só para o leitor e a grava nele pela interface de configuração do próprio aparelho, junto com o catálogo e a sincronização.

A senha não aparece para ninguém. O servidor guarda só o resumo dela. Conectar de novo troca a senha, e desconectar faz a anterior parar de valer.

## O que o leitor acessa

| Pedido | Uso |
|---|---|
| `GET /reader/opds` | Catálogo dos livros com arquivo, em páginas de 50 |
| `GET /reader/books/{id}/book.epub` | Baixa o livro |
| `GET /reader/users/auth` | Confere a senha |
| `GET` e `PUT /reader/syncs/progress` | Lê e guarda a posição, no formato do KOReader |

O leitor não entra na rede privada, então esses caminhos, e só eles, são servidos também em uma porta da rede de casa. A conversa ali não é criptografada: a senha do leitor abre apenas o catálogo e as posições.

## Reconhecer o livro

O leitor identifica cada livro pelo conteúdo do arquivo ou pelo nome dele. O servidor procura, nesta ordem:

1. uma posição já guardada desse documento;
2. um arquivo da estante com a mesma identificação;
3. um livro com o mesmo título.

Se não achar e o leitor disser o título, o livro entra na estante sem arquivo. Sem título, só a posição é guardada.

## Progresso

- A posição vira o progresso do livro, e o primeiro avanço o leva para Lendo.
- A partir de 99,5% o livro é terminado.
- Um livro já terminado não volta a Lendo por causa do leitor. Para reler, a pessoa o reabre na estante.

## Trazer os livros do leitor

Os EPUBs que já estão no leitor podem ser copiados para a estante. A pessoa abre Transferência nele, e o servidor lista e baixa os arquivos pela página web do próprio aparelho. Nada é alterado no leitor.

- A cópia roda no servidor, um livro por vez. O app só mostra o andamento, e pode ser fechado.
- Um livro já lido pelo leitor, mas sem arquivo na estante, recebe o arquivo e mantém o nome, a situação e o progresso.
- O mesmo arquivo não entra duas vezes. Os que têm o tamanho de um arquivo da estante nem são baixados, a menos que o leitor tenha mais arquivos desse tamanho do que ela.
- Arquivos acima de 50 MB, ou que não são EPUBs válidos, são pulados e citados no fim.
- Se o leitor parar de responder, a cópia é interrompida. Começar de novo continua de onde parou.
- O andamento fica só na memória do servidor: reiniciá-lo interrompe a cópia, sem perder os livros que já chegaram.
