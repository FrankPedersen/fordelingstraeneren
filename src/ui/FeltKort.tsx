import { SuitText } from './SuitText';

/** Et kort på det grønne felt; det glider ind, hver gang der lægges et nyt (ui/bevaegelse.css). */
export function FeltKort({ kort }: { kort: string }) {
  return (
    <span key={kort} className="kb-kort">
      <SuitText text={kort} />
    </span>
  );
}

/** Det sidst afsluttede stik, der samles mod vinderen. Kun pynt: teksten under bordet fortæller det samme. */
export function StikSamles({ kort, vinder }: { kort: { plads: string; tekst: string }[]; vinder: string }) {
  return (
    <div className={`kb-stik kb-til-${vinder}`} aria-hidden="true">
      {kort.map((k) => (
        <span key={k.plads} className={`kb-stik-${k.plads}`}>
          <SuitText text={k.tekst} />
        </span>
      ))}
    </div>
  );
}
