import type { Kort, Spiller } from '../dds/dds';
import { tx } from '../../i18n';
import { HaandTekst } from './Spil';

const PLADS: Record<Spiller, string> = { N: 'sp-nord', W: 'sp-vest', E: 'sp-oest', S: 'sp-syd' };

/** Alle fire hænder som et bord (docs/DESIGN.md, "Hænder og bord"): navnet over hånden, hos Syd under. */
export function FireHaender({ haender, navn }: { haender: Record<Spiller, readonly Kort[]>; navn(p: Spiller): string }) {
  const plads = (p: Spiller) => (
    <div className={`sp-plads ${PLADS[p]}`} data-spiller={p}>
      {p !== 'S' && <span className="sp-navn">{navn(p)}</span>}
      <HaandTekst kort={haender[p]} />
      {p === 'S' && <span className="sp-navn">{navn(p)}</span>}
    </div>
  );
  return (
    <div className="sp-bord sp-fire">
      {plads('N')}
      {plads('W')}
      <div className="sp-kompas sp-felt" aria-hidden="true">
        <span className="sp-k-n">N</span>
        <span className="sp-k-v">{tx('V', 'W')}</span>
        <span className="sp-k-oe">{tx('Ø', 'E')}</span>
        <span className="sp-k-s">S</span>
      </div>
      {plads('E')}
      {plads('S')}
    </div>
  );
}
