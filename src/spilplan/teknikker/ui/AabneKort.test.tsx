// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { defaultSpSaved, readSpSaved, type SpSaved } from '../../storage';
import { solveBoard, type Kort } from '../../dds/dds';
import { ddsNode } from '../../dds/node';
import { kortTekst } from '../../spil/tekster';
import { erFaerdig, erNS, kortVaerdier, lovlige, spilKort, tur, type Loeser, type Stilling } from '../../spil/spil';
import { SLUTSTILLINGER, fastModspil, slutstilling } from '../aabne';
import { STILLINGER } from '../teknikker';
import { Teknikker } from './Teknikker';

afterEach(cleanup);

const loeser: Loeser = async (sp) => solveBoard(await ddsNode(), sp);
const P = SLUTSTILLINGER[0];
let gemt: SpSaved;

function Skal({ start }: { start: SpSaved }) {
  const [saved, set] = useState(start);
  gemt = saved;
  return <Teknikker saved={saved} update={set} start={STILLINGER.length} onTilbage={() => undefined} loeser={loeser} />;
}

const knap = (k: Kort) => screen.getByRole('button', { name: kortTekst(k, true) });

/** Spiller til ende. `vaelg` giver kortet for Nord–Syd; modspillet venter appen selv på. */
async function spil(vaelg: (s: Stilling, gode: Kort[], daarlige: Kort[]) => Kort, indtil: () => boolean = () => false) {
  let s = slutstilling(P);
  while (!erFaerdig(s) && !indtil()) {
    if (!erNS(tur(s))) {
      s = spilKort(s, await fastModspil(s, loeser));
      continue;
    }
    const v = await kortVaerdier(s, loeser);
    const bedst = Math.max(...v.map((x) => x.stik));
    const k = vaelg(s, v.filter((x) => x.stik === bedst).map((x) => x.kort), v.filter((x) => x.stik < bedst).map((x) => x.kort));
    await waitFor(() => expect((knap(k) as HTMLButtonElement).disabled).toBe(false), { timeout: 20000 });
    fireEvent.click(knap(k));
    await waitFor(() => expect(screen.getByText(new RegExp(`${kortTekst(k, true).slice(1)} (holder|koster)|Nord–Syd tog|ikke løst`))).toBeTruthy(), { timeout: 20000 });
    s = spilKort(s, k);
  }
}

const gode = (s: Stilling, g: Kort[]) => g.find((k) => lovlige(s).includes(k))!;

describe('Åbne kort', () => {
  it('uden kort, der koster: 10 XP første gang og stillingen er løst', async () => {
    render(<Skal start={defaultSpSaved()} />);
    await spil(gode);
    await waitFor(() => expect(screen.getByText('✓ Løst · +10 XP')).toBeTruthy(), { timeout: 20000 });
    expect(gemt.xp).toBe(10);
    expect(gemt.teknikker).toEqual([P.id]);
    expect(gemt.forsoegt).toEqual([P.id]);
  }, 60000);

  it('Fortryd tager kortet tilbage, og derefter gives der ingen XP', async () => {
    render(<Skal start={defaultSpSaved()} />);
    const s = slutstilling(P);
    const v = await kortVaerdier(s, loeser);
    const daarligt = v.find((x) => x.stik < P.kraev)!.kort;
    fireEvent.click(knap(daarligt));
    fireEvent.click(await screen.findByRole('button', { name: 'Fortryd' }, { timeout: 20000 }));
    expect(knap(daarligt)).toBeTruthy();
    // Et forsøg med et kort, der har kostet, giver hverken XP eller løst stilling.
    await spil(gode);
    await waitFor(() => expect(screen.getByText('Stillingen er ikke løst.')).toBeTruthy(), { timeout: 20000 });
    expect(gemt.xp).toBe(0);
    expect(gemt.teknikker).toBeUndefined();
    // Andet forsøg uden fejl løser stillingen, men uden XP.
    fireEvent.click(screen.getByRole('button', { name: 'Prøv igen' }));
    await spil(gode);
    await waitFor(() => expect(screen.getByText('✓ Løst')).toBeTruthy(), { timeout: 20000 });
    expect(screen.getByText('XP gives kun for første forsøg.')).toBeTruthy();
    expect(gemt.xp).toBe(0);
    expect(gemt.teknikker).toEqual([P.id]);
  }, 90000);

  it('et fortrudt kort er ikke vendepunktet', async () => {
    render(<Skal start={defaultSpSaved()} />);
    let s = slutstilling(P);
    const foerste = (await kortVaerdier(s, loeser)).find((x) => x.stik < P.kraev)!.kort;
    fireEvent.click(knap(foerste));
    fireEvent.click(await screen.findByRole('button', { name: 'Fortryd' }, { timeout: 20000 }));
    // Et godt kort, og derefter et dårligt i stik 1 eller senere, som stopper forsøget.
    for (;;) {
      if (!erNS(tur(s))) {
        s = spilKort(s, await fastModspil(s, loeser));
        continue;
      }
      const v = await kortVaerdier(s, loeser);
      const bedst = Math.max(...v.map((x) => x.stik));
      const d = v.find((x) => x.stik < bedst && s.historik.length >= 4);
      const k = d?.kort ?? v.find((x) => x.stik === bedst)!.kort;
      await waitFor(() => expect((knap(k) as HTMLButtonElement).disabled).toBe(false), { timeout: 20000 });
      fireEvent.click(knap(k));
      s = spilKort(s, k);
      if (d) break;
      await waitFor(() => expect(screen.getByText(/holder\./)).toBeTruthy(), { timeout: 20000 });
    }
    await waitFor(() => expect(screen.getByText(/Vendepunktet var i stik [2-9]/)).toBeTruthy(), { timeout: 20000 });
  }, 90000);

  it('det andet kort, der koster, stopper forsøget og viser vendepunktet', async () => {
    render(<Skal start={defaultSpSaved()} />);
    const daarligt = (s: Stilling, g: Kort[], d: Kort[]) => d[0] ?? gode(s, g);
    let s = slutstilling(P);
    let fejl = 0;
    while (fejl < 2) {
      if (!erNS(tur(s))) {
        s = spilKort(s, await fastModspil(s, loeser));
        continue;
      }
      const v = await kortVaerdier(s, loeser);
      const bedst = Math.max(...v.map((x) => x.stik));
      const d = v.filter((x) => x.stik < bedst).map((x) => x.kort);
      const k = daarligt(s, v.filter((x) => x.stik === bedst).map((x) => x.kort), d);
      await waitFor(() => expect((knap(k) as HTMLButtonElement).disabled).toBe(false), { timeout: 20000 });
      fireEvent.click(knap(k));
      s = spilKort(s, k);
      if (d.includes(k)) {
        fejl++;
        if (fejl === 1) fireEvent.click(await screen.findByRole('button', { name: 'Spil videre' }, { timeout: 20000 }));
      } else await waitFor(() => expect(screen.getByText(/holder\./)).toBeTruthy(), { timeout: 20000 });
    }
    await waitFor(() => expect(screen.getByText(/Vendepunktet var i stik 1/)).toBeTruthy(), { timeout: 20000 });
    expect(screen.queryByRole('button', { name: 'Fortryd' })).toBeNull();
    // Også det kort, der stopper forsøget, får sin dom.
    expect(screen.getByText(/koster \d stik\./)).toBeTruthy();
    expect(gemt.xp).toBe(0);
    expect(gemt.teknikker).toBeUndefined();
  }, 90000);

  it('feltet forsoegt læses og renses, og gamle data er uændrede', () => {
    expect(readSpSaved(defaultSpSaved()).saved.forsoegt).toBeUndefined();
    expect(readSpSaved({ ...defaultSpSaved(), forsoegt: ['t23', 't23', 'x', 7] }).saved.forsoegt).toEqual(['t23']);
  });
});
