import { SuitText } from '../../ui/SuitText';

/** Farvetegnet først på håndens linje. Alle fire tegn har samme bredde, så kortene begynder på samme lodrette linje. */
export function FarveTegn({ tegn }: { tegn: string }) {
  return (
    <span className="sp-tegn">
      <SuitText text={tegn} />
    </span>
  );
}
