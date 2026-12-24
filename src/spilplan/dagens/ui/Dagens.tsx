import { useEffect, useMemo, useState } from 'react';
import { getLang, tx } from '../../../i18n';
import { SuitText } from '../../../ui/SuitText';
import type { Loeser } from '../../spil/spil';
import { kortTekst } from '../../spil/tekster';
import type { SpSaved } from '../../storage';
import { Spil } from '../../ui/Spil';
import { facitPaaMaal, laeringsmaal } from '../laering';
import { dagensSpil, dansDato, hentDagens, type DagensData } from '../dagens';

/**
 * Dagens spil: spillet spilles kort for kort mod DDS (samme skærm som "Spil spillet selv"). Kun det første resultat pr.
 * dag gemmes (det valgfrie felt `dagens` i `spilplan:v1`); ingen XP.
 */
const tekst = (t: { da: string; en: string }) => (getLang() === 'en' ? t.en : t.da);

export const TD = {
  titel: () => tx('Dagens spil', 'Deal of the day'),
  dato: (d: string) => new Intl.DateTimeFormat(getLang() === 'en' ? 'en-GB' : 'da-DK', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`)),
  intro: (dato: string, udspil: string) =>
    tx(
      `${dato}: 3NT af Syd, og Vest har spillet ${udspil} ud. Alle får det samme spil, og der kommer et nyt ved midnat.`,
      `${dato}: 3NT by South, and West has led the ${udspil}. Everyone gets the same deal, and a new one arrives at midnight (Danish time).`,
    ),
  foerste: (n: number) => tx(`Dit første forsøg i dag gav ${n} stik.`, `Your first attempt today took ${n} tricks.`),
  henter: () => tx('Spillet hentes …', 'Loading the deal …'),
  fejl: () => tx('Dagens spil kunne ikke hentes.', 'The deal of the day could not be loaded.'),
  tilbage: () => tx('Til Spilplan', 'To Game plan'),
  maal: () => tx('Dagens læringsmål', 'Today’s learning goals'),
  svar: () => tx('Efter spillet', 'After the deal'),
};

interface Props {
  saved: SpSaved;
  update(next: SpSaved): void;
  onTilbage(): void;
  /** Kun testene: data, dato og en løser i Node. */
  data?: DagensData;
  dato?: string;
  loeser?: Loeser;
  fordelinger?: number;
}

export function Dagens({ saved, update, onTilbage, data: givet, dato: givenDato, loeser, fordelinger }: Props) {
  const [data, setData] = useState<DagensData | null>(givet ?? null);
  const [fejl, setFejl] = useState(false);
  const [dato] = useState(() => givenDato ?? dansDato());
  const spil = useMemo(() => (data ? dagensSpil(data, dato) : null), [data, dato]);

  useEffect(() => {
    if (data) return;
    let aktiv = true;
    hentDagens().then(
      (d) => aktiv && setData(d),
      () => aktiv && setFejl(true),
    );
    return () => {
      aktiv = false;
    };
  }, [data]);

  const [spillet, setSpillet] = useState(false);
  const resultat = saved.dagens?.dato === dato ? saved.dagens.stik : null;
  return (
    <>
      <header className="screen-head">
        <h1>{TD.titel()}</h1>
      </header>
      {!spil ? (
        <section className="card sp-status">
          <p role="status">{fejl ? TD.fejl() : TD.henter()}</p>
          <button type="button" className="btn wide" onClick={onTilbage}>
            {TD.tilbage()}
          </button>
        </section>
      ) : (
        <>
          <p className="sp-intro">
            <SuitText text={TD.intro(TD.dato(dato), kortTekst(spil.udspil, getLang() !== 'en'))} />
          </p>
          {resultat !== null && <p className="sp-note">{TD.foerste(resultat)}</p>}
          <section className="card sp-sektion" aria-labelledby="sp-dagens-maal">
            <h2 id="sp-dagens-maal">{TD.maal()}</h2>
            <ul className="sp-maal">
              {laeringsmaal(spil.alle, spil.udspil).map((t) => (
                <li key={t.da}>
                  <SuitText text={tekst(t)} />
                </li>
              ))}
            </ul>
            {(spillet || resultat !== null) && (
              <div className="sp-facit" role="status">
                <h3>{TD.svar()}</h3>
                {facitPaaMaal(spil.alle).map((t) => (
                  <p key={t.da}>
                    <SuitText text={tekst(t)} />
                  </p>
                ))}
              </div>
            )}
          </section>
          <div className="cols">
            <Spil
              opgave={{ kontrakt: '3NT', seed: spil.seed }}
              start={spil.start}
              alle={spil.alle}
              udenXp
              vifte
              xpGivet={false}
              tilbageTekst={TD.tilbage()}
              onFaerdig={(stik) => {
                setSpillet(true);
                if (resultat === null) update({ ...saved, dagens: { dato, stik } });
              }}
              onTilbage={onTilbage}
              loeser={loeser}
              fordelinger={fordelinger}
            />
          </div>
        </>
      )}
    </>
  );
}
