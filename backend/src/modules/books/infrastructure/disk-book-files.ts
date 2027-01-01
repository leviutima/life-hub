import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../shared/infrastructure/config/env.schema.js';
import {
  type BookFileKind,
  BookFiles,
  type StoredFile,
} from '../application/ports/book-files.js';
import { BookFilesUnavailableError } from '../domain/errors.js';
import { documentIdOf } from './document-id.js';

const EXTENSIONS: Record<BookFileKind, string> = {
  book: '.epub',
  cover: '.cover',
};

const isMissing = (error: unknown) =>
  (error as NodeJS.ErrnoException).code === 'ENOENT';

@Injectable()
export class DiskBookFiles extends BookFiles {
  constructor(private readonly config: ConfigService<Env, true>) {
    super();
  }

  async save(
    owner: string,
    id: string,
    content: Uint8Array,
    cover: Uint8Array | null,
  ): Promise<void> {
    const folder = this.folderOf(owner);
    if (!folder) {
      throw new BookFilesUnavailableError();
    }
    await mkdir(folder, { recursive: true, mode: 0o700 });
    if (cover) {
      await this.put(folder, `${id}${EXTENSIONS.cover}`, cover);
    } else {
      await rm(join(folder, `${id}${EXTENSIONS.cover}`), { force: true });
    }
    await this.put(folder, `${id}${EXTENSIONS.book}`, content);
  }

  async find(
    owner: string,
    id: string,
    kind: BookFileKind,
  ): Promise<StoredFile | null> {
    const folder = this.folderOf(owner);
    if (!folder) {
      return null;
    }
    const path = join(folder, `${id}${EXTENSIONS[kind]}`);
    try {
      return { path, size: (await stat(path)).size };
    } catch (error) {
      if (isMissing(error)) {
        return null;
      }
      throw error;
    }
  }

  async documentId(owner: string, id: string): Promise<string | null> {
    const file = await this.find(owner, id, 'book');
    return file && documentIdOf(file.path);
  }

  async ids(owner: string): Promise<string[]> {
    const folder = this.folderOf(owner);
    if (!folder) {
      return [];
    }
    try {
      return (await readdir(folder))
        .filter((name) => name.endsWith(EXTENSIONS.book))
        .map((name) => name.slice(0, -EXTENSIONS.book.length));
    } catch (error) {
      if (isMissing(error)) {
        return [];
      }
      throw error;
    }
  }

  async remove(owner: string, id: string): Promise<void> {
    const folder = this.folderOf(owner);
    if (folder) {
      for (const extension of Object.values(EXTENSIONS)) {
        await rm(join(folder, `${id}${extension}`), { force: true });
      }
    }
  }

  private async put(
    folder: string,
    name: string,
    content: Uint8Array,
  ): Promise<void> {
    const partial = join(folder, `${randomUUID()}.part`);
    try {
      await writeFile(partial, content, { mode: 0o600 });
      await rename(partial, join(folder, name));
    } catch (error) {
      await rm(partial, { force: true });
      throw error;
    }
  }

  private folderOf(owner: string): string | null {
    const root = this.config.get('LIFEHUB_BOOKS_DIR', { infer: true });
    return root
      ? join(root, createHash('sha256').update(owner).digest('hex'))
      : null;
  }
}
