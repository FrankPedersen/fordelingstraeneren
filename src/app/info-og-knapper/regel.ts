/*
 * ⓘ-reglen og hjælpeteksterne målt på en tegnet skærm (../SPEC-navigation-og-layout.md, del 4, accepttest 1, 2 og 6).
 * Kun til testene: `info.test.tsx` kører dem i jsdom, og `scripts/tjek-info-og-knapper.mjs` sender dem til Chrome med
 * `toString()`. Hver funktion står derfor for sig selv uden import og uden navne udefra.
 */

/**
 * Fejl mod ⓘ-reglen under `rod`; en tom liste, når alt følger reglen:
 * - en ⓘ står aldrig inde i et link, en knap eller et kort, der selv er et link;
 * - en ⓘ står aldrig ved siden af en knap: dens række har ingen anden knap, intet link og intet felt (tekstlinket
 *   "← <forælder>" står på sin egen linje over titlen og tæller ikke);
 * - et kort (`.card`) har højst én ⓘ, og den står i kortets overskriftslinje: rækken er kortets første element (også
 *   inde i en spalte, der er kortets første element) og har en overskrift, et mærke eller spørgsmålet. I en opgave,
 *   hvor kortet begynder med bordets spalte (`.wide-left`), er overskriftslinjen opgavespaltens (`.wide-right`) første
 *   række: dér står spørgsmålet, øverst ved siden af bordet fra 1000 px;
 * - sidens titel (h1) har højst én.
 * Skjulte elementer (`[hidden]`) tæller ikke.
 */
export function infoFejl(rod: ParentNode): string[] {
  const fejl: string[] = [];
  const OVERSKRIFT = ':scope > :is(h1, h2, h3, h4, h5, h6, legend, .eyebrow, .he-eyebrow, .pr-eyebrow, .prompt, .feedback-title)';
  const KNAP = 'button, a[href], input, select, textarea, [role=button], [role=link], [role=tab]';
  const synlig = (e: Element) => !e.closest('[hidden]');
  const navn = (b: Element) => b.getAttribute('aria-label') ?? '?';
  const tekst = (e: Element) => (e.getAttribute('aria-label') || e.textContent || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 40);
  const knapper = [...rod.querySelectorAll('.info-btn')].filter(synlig);
  for (const b of knapper) {
    const info = b.closest('.info') ?? b;
    const raekke = info.parentElement!;
    const n = navn(b);
    if (raekke.closest('a, button, [role=link], [role=button], .track-card')) fejl.push(`${n}: står inde i et link eller en knap`);
    const andre = [...raekke.querySelectorAll(KNAP)].filter((k) => !info.contains(k) && !k.closest('.tilbage') && synlig(k));
    if (andre.length) fejl.push(`${n}: står ved en knap (${andre.map(tekst).join(', ')})`);
    const kort = info.closest('.card');
    if (kort) {
      let ok = !!raekke.querySelector(OVERSKRIFT);
      for (let e: Element = raekke; e !== kort; e = e.parentElement!) {
        const foerst = e.parentElement!.firstElementChild === e;
        const efterBordet = e.classList.contains('wide-right') && e.previousElementSibling === e.parentElement!.firstElementChild && !!e.previousElementSibling?.classList.contains('wide-left');
        if (!foerst && !efterBordet) ok = false;
      }
      if (!ok) fejl.push(`${n}: står ikke i kortets overskriftslinje`);
    }
  }
  for (const kort of [...rod.querySelectorAll('.card')].filter(synlig)) {
    const egne = knapper.filter((b) => b.closest('.card') === kort);
    if (egne.length > 1) {
      const titel = kort.querySelector('h1, h2, h3, legend, .eyebrow, .prompt');
      fejl.push(`kortet "${titel ? tekst(titel) : kort.className}" har ${egne.length} ⓘ: ${egne.map(navn).join(', ')}`);
    }
  }
  for (const h of [...rod.querySelectorAll('h1')].filter(synlig)) {
    const egne = knapper.filter((b) => (b.closest('.info') ?? b).parentElement === h.parentElement);
    if (egne.length > 1) fejl.push(`titlen "${tekst(h)}" har ${egne.length} ⓘ: ${egne.map(navn).join(', ')}`);
  }
  return fejl;
}

/** Et emne i en ⓘ: overskriften (kun i en samlet ⓘ) og teksten. */
export interface Hjaelpeemne {
  /** ⓘ-knappens navn ("Hjælp: Modspil"). */
  info: string;
  titel: string | null;
  tekst: string;
}

/**
 * Åbner alle ⓘ under `rod` (klik på de lukkede) og læser deres emner: en samlet ⓘ (`.info-list`) giver ét emne pr.
 * punkt med overskriften for sig, en almindelig ⓘ ét emne med hele teksten. Mellemrum er slået sammen.
 */
export function hjaelpeemner(rod: ParentNode, klik = (b: HTMLElement) => b.click()): Hjaelpeemne[] {
  const ren = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
  const ud: Hjaelpeemne[] = [];
  for (const b of [...rod.querySelectorAll<HTMLElement>('.info-btn')]) {
    if (b.closest('[hidden]')) continue;
    if (b.getAttribute('aria-expanded') !== 'true') klik(b);
    const id = b.getAttribute('aria-controls');
    const boks = id ? b.ownerDocument.getElementById(id) : null;
    if (!boks) continue;
    const krop = boks.querySelector('.info-box-body') ?? boks;
    const info = b.getAttribute('aria-label') ?? '?';
    const punkter = [...krop.querySelectorAll('.info-item')];
    if (punkter.length) {
      for (const p of punkter) {
        const titel = p.querySelector(':scope > strong');
        const resten = [...p.childNodes].filter((c) => c !== titel);
        ud.push({ info, titel: ren(titel?.textContent), tekst: ren(resten.map((c) => c.textContent).join(' ')) });
      }
    } else ud.push({ info, titel: null, tekst: ren(krop.textContent) });
  }
  return ud;
}
