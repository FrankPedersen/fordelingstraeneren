/**
 * Forsiden af et spillekort (Dagens spil): hjørnetal med danske bogstaver, talkort med det rigtige antal
 * farvesymboler og billedkort med tegning (kort/LICENS.md). Kun pynt; knappen omkring bærer kortets navn.
 */
import type { Kort } from '../dds/dds';
import { SuitText } from '../../ui/SuitText';

const billeder = import.meta.glob<string>('./kort/*.webp', { eager: true, query: '?url', import: 'default' });
const BILLED: Record<string, string> = { J: 'B', Q: 'D', K: 'K' };

/** Symbolernes pladser som på et rigtigt kort: [vandret, lodret] i procent af kortets midte. */
const V = 0;
const M = 50;
const H = 100;
const raekke = (y: number): [number, number][] => [
  [V, y],
  [H, y],
];
export const PLADSER: Record<string, [number, number][]> = {
  A: [[M, 50]],
  '2': [[M, 0], [M, 100]],
  '3': [[M, 0], [M, 50], [M, 100]],
  '4': [...raekke(0), ...raekke(100)],
  '5': [...raekke(0), [M, 50], ...raekke(100)],
  '6': [...raekke(0), ...raekke(50), ...raekke(100)],
  '7': [...raekke(0), [M, 25], ...raekke(50), ...raekke(100)],
  '8': [...raekke(0), [M, 25], ...raekke(50), [M, 75], ...raekke(100)],
  '9': [...raekke(0), ...raekke(33.3), [M, 50], ...raekke(66.7), ...raekke(100)],
  T: [...raekke(0), [M, 17], ...raekke(33.3), ...raekke(66.7), [M, 83], ...raekke(100)],
};

export function Kortflade({ kort, rang }: { kort: Kort; rang: string }) {
  const symbol = '♠♥♦♣'['SHDC'.indexOf(kort[0])];
  const billede = BILLED[kort[1]] && billeder[`./kort/${BILLED[kort[1]]}${kort[0]}.webp`];
  const hjoerne = (
    <>
      <span>{rang}</span>
      <span className="sp-vsymbol">
        <SuitText text={symbol} />
      </span>
    </>
  );
  return (
    <span className="sp-vflade" aria-hidden="true">
      <span className="sp-vhj">{hjoerne}</span>
      {billede ? (
        <img className="sp-vbillede" src={billede} alt="" />
      ) : (
        <span className={kort[1] === 'A' ? 'sp-vmidte sp-ves' : 'sp-vmidte'}>
          {PLADSER[kort[1]].map(([x, y]) => (
            <span key={`${x}-${y}`} className={y > 50 ? 'sp-vprik sp-vvendt' : 'sp-vprik'} style={{ left: `${x}%`, top: `${y}%` }}>
              <SuitText text={symbol} />
            </span>
          ))}
        </span>
      )}
      <span className="sp-vhj sp-vbund">{hjoerne}</span>
    </span>
  );
}
