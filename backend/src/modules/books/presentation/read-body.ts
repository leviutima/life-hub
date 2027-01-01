import type { IncomingMessage } from 'node:http';
import { PayloadTooLargeException } from '@nestjs/common';

export async function readBody(
  request: IncomingMessage,
  limit: number,
): Promise<Uint8Array> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size <= limit) {
      chunks.push(chunk);
    } else {
      chunks.length = 0;
    }
  }
  if (size > limit) {
    throw new PayloadTooLargeException({
      statusCode: 413,
      error: 'book_too_large',
      message: 'The file is too large',
    });
  }
  return Buffer.concat(chunks);
}
