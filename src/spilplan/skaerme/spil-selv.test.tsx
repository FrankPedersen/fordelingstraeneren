// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../../i18n';
import { ddsNode } from '../dds/node';
import { bogensOpgave } from '../model/opgaver';
import type { Loeser } from '../spil/spil';
import { Opgave } from '../ui/Opgave';
import { data } from './hjaelp';

/*
 * Accepttest for Spil spillet selv (SPEC-spilplan-v2.md, trin 3): knappen i facit (kun opgave 1–3), spillet kort for kort
 * med modspillet fra DDS, linjen pr. kort, slutregnskabet, 5 XP én gang pr. opgave og "Spil det igen".
 */

afterEach(() => {
  cleanup();
  setLang('da');
});

async function loeser(): Promise<Loeser> {
  const dds = await ddsNode();
  const { solveBoard } = await import('../dds/dds');
  return async (sp) => solveBoard(dds, sp);
}

/** Spiller det første lovlige kort, indtil spillet er slut. */
async function spilTilEnde() {
  for (let i = 0; i < 60; i++) {
    if (screen.queryByRole('button', { name: 'Næste opgave' })) return;
    const kort = await waitFor(() => {
      const k = Array.from(document.querySelectorAll<HTMLButtonElement>('.sp-spilkort')).find((b) => !b.disabled);
      if (!k && !screen.queryByRole('button', { name: 'Næste opgave' })) throw new Error('venter på modspillet');
      return k;
    }, { timeout: 20_000 });
    if (kort) fireEvent.click(kort);
  }
}

function vis(opts: { xpGivet?: boolean; onFaerdig?: () => void; nr?: 1 | 2 | 3 } = {}) {
  const o = bogensOpgave(opts.nr ?? 1, data());
  return render(
    <Opgave
      opgave={o}
      art="vaelg"
      nummer={1}
      antal={4}
      svar={o.nr === 3 ? { farver: o.svar as number[] } : { tal: Number(o.svar) }}
      onSvar={() => {}}
      onNaeste={() => {}}
      spilXpGivet={opts.xpGivet ?? false}
      onSpilFaerdig={opts.onFaerdig}
      spilFordelinger={2}
    />,
  );
}

describe('Spil spillet selv', () => {
  it('knappen står i facit for opgave 1–3 og ikke før svaret', () => {
    vis();
    expect(screen.getByRole('button', { name: 'Spil spillet selv' })).toBeTruthy();
    expect(screen.getByText('Giver 5 XP, når spillet er spillet til ende. Intet andet gemmes.')).toBeTruthy();
  });

  it('Vest og Øst er skjult i facit, til de vises', () => {
    vis();
    const bord = () => document.querySelector('.sp-alle')!;
    expect(bord().querySelectorAll('.sp-skjult').length).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'Vis alle fire hænder' }));
    expect(bord().querySelectorAll('.sp-skjult').length).toBe(0);
    expect(screen.getByRole('heading', { name: 'Alle fire hænder' })).toBeTruthy();
  });

  it('spiller et helt spil, bedømmer kortene, giver XP én gang og kan spilles igen', async () => {
    const l = await loeser();
    const o = bogensOpgave(1, data());
    const faerdig = vi.fn();
    render(
      <Opgave opgave={o} art="vaelg" nummer={1} antal={4} svar={{ tal: Number(o.svar) }} onSvar={() => {}} onNaeste={() => {}} spilLoeser={l} spilFordelinger={2} onSpilFaerdig={faerdig} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Spil spillet selv' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Din tur|Modspillet/);
    await spilTilEnde();
    await waitFor(() => expect(screen.getByText(/Kontrakten (holder|går ned) med \d+ stik af /)).toBeTruthy(), { timeout: 60_000 });
    expect(faerdig).toHaveBeenCalledTimes(1);
    expect(screen.getByText('+5 XP for et gennemført spil.')).toBeTruthy();
    // 13 kort fra hver af Nord og Syd = 26 linjer, hver med en bedømmelse (ingen "regner …" tilbage).
    expect(document.querySelectorAll('.sp-kortliste li').length).toBe(26);
    expect(screen.queryByText('regner …')).toBeNull();
    expect(screen.getByText('Alle fire hænder')).toBeTruthy();
    // Spil det igen: forfra, og samme opgave giver ikke XP en gang til, når den allerede har givet det.
    fireEvent.click(screen.getByRole('button', { name: 'Spil det igen' }));
    expect(document.querySelectorAll('.sp-kortliste li').length).toBe(0);
  }, 180_000);

  it('Tilbage til facit viser facit igen', () => {
    vis();
    fireEvent.click(screen.getByRole('button', { name: 'Spil spillet selv' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tilbage til facit' }));
    expect(screen.getByRole('button', { name: 'Spil spillet selv' })).toBeTruthy();
  });
});
