import { strToU8, zipSync } from 'fflate';

export const PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
]);

export interface SampleEpub {
  metadata?: string;
  manifest?: string;
  files?: Record<string, Uint8Array>;
}

export function sampleEpub({
  metadata = '<dc:title>Dom Casmurro</dc:title><dc:creator>Machado de Assis</dc:creator>',
  manifest = '<item id="c" href="images/my%20cover.png" media-type="image/png" properties="cover-image"/>',
  files = { 'OEBPS/images/my cover.png': PNG },
}: SampleEpub = {}): Uint8Array {
  return zipSync({
    mimetype: strToU8('application/epub+zip'),
    'META-INF/container.xml': strToU8(
      '<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    ),
    'OEBPS/content.opf': strToU8(
      `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/"><metadata>${metadata}</metadata><manifest>${manifest}</manifest></package>`,
    ),
    ...files,
  });
}
