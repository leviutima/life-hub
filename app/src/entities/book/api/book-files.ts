import { useQuery } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { lifeHub, parseJson, UnreachableError } from '@/shared/api';
import { createId, synchronizer } from '@/shared/records';
import type { Book } from '../model/book';

const EPUB_TYPE = 'application/epub+zip';
const UNKNOWN_TYPE = 'application/octet-stream';
export const LARGEST_BOOK = 50 * 1024 * 1024;

export class BookTooLargeError extends Error {}

export async function pickBookFile(): Promise<File | null> {
  const picked = await File.pickFileAsync({
    mimeTypes: [EPUB_TYPE, UNKNOWN_TYPE],
  });
  return picked.canceled ? null : picked.result;
}

export async function sendBookFile(
  id: string,
  file: File,
  onProgress: (share: number) => void,
): Promise<void> {
  if (file.size > LARGEST_BOOK) {
    throw new BookTooLargeError();
  }
  await lifeHub.transfer(`/books/${id}/file`, async (url, headers) => {
    try {
      const { status, body } = await file.upload(url, {
        httpMethod: 'PUT',
        mimeType: EPUB_TYPE,
        headers: { ...headers, 'Content-Type': EPUB_TYPE },
        onProgress: ({ bytesSent, totalBytes }) =>
          onProgress(totalBytes > 0 ? bytesSent / totalBytes : 0),
      });
      return { status, body: parseJson(body) };
    } catch {
      throw new UnreachableError();
    }
  });
  await synchronizer.sync();
}

export async function removeBookFile(id: string): Promise<void> {
  try {
    await lifeHub.delete(`/books/${id}/file`);
  } catch {
    return;
  }
}

export function useBookCover({ id, file }: Book): string | null {
  const hash = file?.cover ? file.hash : null;
  const { data } = useQuery({
    queryKey: ['book-cover', id, hash],
    queryFn: () => coverOf(id, hash!),
    enabled: hash !== null,
    staleTime: Infinity,
  });
  return data ?? null;
}

async function coverOf(id: string, hash: string): Promise<string> {
  const cover = new File(Paths.cache, `book-${id}-${hash}`);
  if (!cover.exists) {
    await lifeHub.transfer(`/books/${id}/cover`, async (url, headers) => {
      const partial = await File.downloadFileAsync(
        url,
        new File(Paths.cache, `${createId()}.part`),
        { headers },
      );
      await partial.move(cover, { overwrite: true });
      return { status: 200, body: null };
    });
  }
  return cover.uri;
}
