import { useState } from 'react';
import { BookTooLargeError, pickBookFile, sendBookFile } from '@/entities/book';
import { ApiError, UnreachableError } from '@/shared/api';

interface Sending {
  share: number | null;
  problem: string | null;
}

const IDLE: Sending = { share: null, problem: null };

export function useSendBook() {
  const [state, setState] = useState(IDLE);
  const send = async (id: string): Promise<boolean> => {
    setState(IDLE);
    try {
      const file = await pickBookFile();
      if (!file) {
        return false;
      }
      setState({ share: 0, problem: null });
      await sendBookFile(id, file, (share) =>
        setState({ share, problem: null }),
      );
      setState(IDLE);
      return true;
    } catch (error) {
      setState({ share: null, problem: problemOf(error) });
      return false;
    }
  };
  return { ...state, send };
}

export function problemOf(error: unknown): string {
  if (error instanceof UnreachableError) {
    return 'O servidor não respondeu. Veja a conexão e tente de novo.';
  }
  const code = error instanceof ApiError ? error.code : null;
  if (error instanceof BookTooLargeError || code === 'book_too_large') {
    return 'O arquivo passa de 50 MB.';
  }
  if (code === 'invalid_book') {
    return 'Não consegui ler este arquivo. Ele precisa ser um EPUB.';
  }
  return 'Não consegui guardar o livro. Tente de novo.';
}
