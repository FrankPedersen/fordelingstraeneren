import { ddsSolveBoard } from '../src/spilplan/dds/client';

const ut = document.getElementById('ut') as HTMLElement;
const t0 = performance.now();
try {
  // Spil 1 i datasættet: Vest spiller ud mod 3NT; Syds stik er 13 minus Vests bedste (opgavens dd.faktisk er 8).
  const pbn = 'N:Q6.432.Q986.AK92 AT74.K7.KJT74.76 KJ8.AJ86.A52.QJT 9532.QT95.3.8543';
  const foerste = await ddsSolveBoard({ pbn, trumf: 'NT', udspiller: 'W', stik: [] });
  const t1 = performance.now();
  const andet = await ddsSolveBoard({ pbn, trumf: 'H', udspiller: 'W', stik: [] });
  ut.textContent = JSON.stringify({
    ok: true,
    sydsStikNT: 13 - Math.max(...foerste.map((v) => v.stik)),
    sydsStikH: 13 - Math.max(...andet.map((v) => v.stik)),
    msFoerste: Math.round(t1 - t0),
    msAndet: Math.round(performance.now() - t1),
  });
} catch (fejl) {
  ut.textContent = JSON.stringify({ ok: false, fejl: String(fejl) });
}
await fetch('/faerdig');
