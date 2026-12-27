export const AREAS = [
  { id: 'trabalho', name: 'Trabalho' },
  { id: 'casa', name: 'Casa' },
  { id: 'saude', name: 'Saúde' },
  { id: 'estudos', name: 'Estudos' },
  { id: 'pessoal', name: 'Pessoal' },
] as const;

export function areaName(id: string | null): string | null {
  return AREAS.find((area) => area.id === id)?.name ?? id;
}
