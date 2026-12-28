interface Option {
  value: string;
  label: string;
}

export const PLACES: readonly Option[] = [
  { value: 'bedroom', label: 'No quarto' },
  { value: 'home', label: 'Em casa' },
  { value: 'work', label: 'No trabalho' },
  { value: 'street', label: 'Na rua' },
  { value: 'other', label: 'Outro lugar' },
];

export const FEELINGS: readonly Option[] = [
  { value: 'bored', label: 'Tédio' },
  { value: 'lazy', label: 'Preguiça' },
  { value: 'tired', label: 'Cansaço' },
  { value: 'stressed', label: 'Estresse' },
  { value: 'sad', label: 'Tristeza' },
  { value: 'lonely', label: 'Solidão' },
  { value: 'happy', label: 'Alegria' },
  { value: 'hungry', label: 'Fome' },
];

export const placeName = (value: string | null) => nameIn(PLACES, value);
export const feelingName = (value: string | null) => nameIn(FEELINGS, value);

function nameIn(
  options: readonly Option[],
  value: string | null,
): string | null {
  return options.find((option) => option.value === value)?.label ?? value;
}
