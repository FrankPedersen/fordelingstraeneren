import { describe, expect, it } from 'vitest';
import data from '../content/normal-model.json';
import { NORMAL_LIMITS } from './normalmodel';

// MODEL.md læses fra disken (som stylesheetet i ../ui/components.test.ts).
const nodeFs = 'node:fs';
const fs = (await import(/* @vite-ignore */ nodeFs)) as { readFileSync(path: URL, encoding: 'utf8'): string };
const md = fs.readFileSync(new URL('../../../docs/MODEL.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

/** Procent med én decimal og decimalkomma, halve op, regnet med heltal som skærmen "Hvilken model?". */
const percent = (k: number, n: number) => `${(Math.floor((2000 * k + n) / (2 * n)) / 10).toFixed(1).replace('.', ',')} %`;

/** Tabellen mellem markørerne i MODEL.md, afsnit 10. */
function table(name: string): string[] {
  const m = md.match(new RegExp(`<!-- normal-model:${name} -->\\n([\\s\\S]*?)\\n<!-- /normal-model:${name} -->`));
  if (!m) throw new Error(`MODEL.md har ingen tabel ${name}`);
  return m[1].split('\n').slice(2);
}

/*
 * SPEC-modelvalg.md: docs/MODEL.md har afsnittet "Den normale model" med grænserne og tabellerne pr. værdi. Tallene i
 * tabellerne skal være de samme som i normal-model.json, som normal_model.py --app skriver.
 */
describe('MODEL.md, afsnit 10: den normale model', () => {
  it('tabellerne pr. værdi er de samme som i normal-model.json', () => {
    for (const name of ['4M', 'lilleslem'] as const) {
      const rows = data.prVaerdi[name].map((r) => `| ${r.vaerdi} | ${percent(r.holder, r.fordelinger)} | ${r.fordelinger} |`);
      expect(table(name), name).toEqual(rows);
    }
  });

  it('grænserne er filens: 25 – 31 – 35 og 3NT 25 hp', () => {
    expect(md).toContain(`| 4M | ${NORMAL_LIMITS.game} | – |`);
    expect(md).toContain(`| 3NT | ${data.graenser['3NT']} hp (sansmodellen, afsnit 2) | stoppere |`);
    expect(md).toContain(`| Lilleslem | ${NORMAL_LIMITS.slam} | højst ét manglende nøglekort |`);
    expect(md).toContain(`| Storeslem i farve | ${NORMAL_LIMITS.grand} | alle fem nøglekort |`);
    // Antallet af fordelinger med mellemrum som tusindtalsskilletegn, uanset linjeombrydningen.
    const deals = String(data.sammenligning.fordelinger).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    expect(md.replace(/\s+/g, ' ')).toContain(`${deals} dobbeltdummy-fordelinger`);
  });
});
