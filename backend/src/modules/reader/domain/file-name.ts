import { createHash } from 'node:crypto';

const LONGEST_NAME = 100;
const LONGEST_TITLE = 160;
const LONGEST_AUTHOR = 120;

export function documentIdsByName(title: string, author: string): string[] {
  const name = cut(title, LONGEST_TITLE);
  const by = cut(author, LONGEST_AUTHOR);
  const names = by ? [`${by} - ${name}`, `${name} - ${by}`, name] : [name];
  return names.map((base) =>
    createHash('md5')
      .update(`${fileName(base)}.epub`)
      .digest('hex'),
  );
}

export function fileName(base: string): string {
  const clean = Array.from(base.replace(/^[ .]+/, ''))
    .filter((letter) => letter >= ' ' && letter !== '\x7f')
    .map((letter) => (/[/\\:*?"<>|]/.test(letter) ? '_' : letter))
    .join('');
  return cut(clean, LONGEST_NAME).replace(/[ .]+$/, '') || 'book';
}

function cut(text: string, bytes: number): string {
  let size = 0;
  let kept = '';
  for (const letter of text) {
    size += Buffer.byteLength(letter);
    if (size > bytes) {
      break;
    }
    kept += letter;
  }
  return kept;
}
