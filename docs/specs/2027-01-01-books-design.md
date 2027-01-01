# Life Hub: livros

Uma estante no Life Hub com o que está sendo lido, o que está na fila e o que já foi lido. É a primeira de quatro etapas para ligar o leitor Xteink X4.

## Etapas

1. **Estante (este desenho):** livros, arquivos, progresso marcado à mão e metas.
2. **Leitor:** catálogo, progresso, sessões e destaques vindos do aparelho, e a tela de descanso.
3. **Tela inicial própria no leitor.**
4. **Pedidos ao assistente sobre livros.**

## Estante

- **Início:** um bloco Livros com o que está sendo lido e o progresso. Sem nada em leitura, leva à estante.
- **Livros:** Lendo, Na fila e Lidos, com capas. O **+** envia um EPUB ou cria um livro só com título e autor, para os de papel.
- **Livro:** capa, título, autor, progresso, situação, número de páginas e data em que terminou.

Com o número de páginas, o progresso é marcado pela página. Sem ele, pela porcentagem. Passar de zero leva o livro da fila para Lendo. Chegar a 100% termina o livro.

## Metas

Uma meta por número pode somar os livros terminados. Contam os terminados depois que a meta foi criada.

## Dados

Dois tipos novos de registro, que funcionam sem conexão como os outros:

| Tipo | Identificador | Dados |
|---|---|---|
| `book` | próprio | título, autor, situação (`queue`, `reading`, `done`), páginas, começo, fim, arquivo |
| `book_progress` | o do livro | porcentagem e momento |

O progresso fica separado para que o leitor possa atualizá-lo sem apagar uma edição feita no celular.

## Arquivos

| Pedido | O que faz |
|---|---|
| `PUT /books/{id}/file` | Recebe o EPUB, lê título, autor e capa, e cria ou completa o livro |
| `GET /books/{id}/file` | Devolve o EPUB |
| `GET /books/{id}/cover` | Devolve a capa |
| `DELETE /books/{id}/file` | Apaga o arquivo |

- Ficam em `LIFEHUB_BOOKS_DIR`, em uma pasta por conta. Sem essa pasta, a estante funciona sem arquivos.
- O limite é de 50 MB. Um arquivo que não é EPUB é recusado e nada é guardado.
- Apagar um livro apaga o arquivo. Se o servidor não respondeu na hora, ele limpa no próximo envio.
- Os arquivos não entram no backup do banco: só os dados dos livros entram.

## O que o assistente recebe

`book.created`, `book.changed`, `book.completed`, `book.deleted` e `book.progressed`, com título, autor e situação. O conteúdo do livro não é enviado.
