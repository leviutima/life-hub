import { z } from 'zod';

const MOST_NAMES = 3;

export const bookImportSchema = z.object({
  state: z.enum(['running', 'finished', 'interrupted']),
  total: z.number().nullable(),
  added: z.number(),
  known: z.number(),
  refused: z.array(z.string()),
});

export type BookImport = z.infer<typeof bookImportSchema>;

export const seenIn = ({ added, known, refused }: BookImport): number =>
  added + known + refused.length;

export function summaryOf({
  total,
  added,
  known,
  refused,
}: BookImport): string {
  if (total === 0) {
    return 'Não achei nenhum EPUB no leitor.';
  }
  const parts = [
    added === 0
      ? 'Nenhum livro novo.'
      : added === 1
        ? '1 livro novo na estante.'
        : `${added} livros novos na estante.`,
  ];
  if (known > 0) {
    parts.push(known === 1 ? '1 já estava lá.' : `${known} já estavam lá.`);
  }
  if (refused.length > 0) {
    const rest = refused.length - MOST_NAMES;
    parts.push(
      `Não consegui ler: ${refused.slice(0, MOST_NAMES).join(', ')}${rest > 0 ? ` e mais ${rest}` : ''}.`,
    );
  }
  return parts.join(' ');
}
