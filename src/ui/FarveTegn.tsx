import { SuitText } from './SuitText';

/** Farvetegnet først på håndens linje. Alle fire tegn har samme bredde, så kortene begynder på samme lodrette linje. */
export function FarveTegn({ tegn }: { tegn: string }) {
  return (
    <span className="farvetegn">
      <SuitText text={tegn} />
    </span>
  );
}
