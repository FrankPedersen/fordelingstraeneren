import { TilbageKnap } from '../../ui/TilbageKnap';
import { useEffect, useRef, useState } from 'react';
import { formatInt } from '../../engine/format';
import type { Saved } from '../../engine/storage';
import { persistence, requestPersistence, type Persistence } from '../../farvebehandling/storage';
import { getLang, tx } from '../../i18n';
import { Info } from '../../ui/Info';
import { Ramme } from '../../ui/Ramme';
import { eksporterAlt, laesAlle, laesFil, lager, senesteEksport, SPORENE, type FilFejl, type SporData, type SporId } from '../dineData';

interface DataScreenProps {
  /** Fordelingssporets data, som appen har i hånden. */
  saved: Saved;
  onSave(saved: Saved): void;
}

const navnPaa = (id: SporId) => {
  const { navn } = SPORENE.find((s) => s.id === id)!;
  return getLang() === 'en' ? navn.en : navn.da;
};

/** XP, antal sessioner og dagen for den seneste, så en gammel kopi kan kendes fra en ny. */
function resume(d: { xp: number; sessions: unknown[] }): string {
  const sidste = (d.sessions.at(-1) as { day?: string } | undefined)?.day;
  const antal = d.sessions.length;
  const dele = [`${formatInt(d.xp)} XP`, tx(`${antal} ${antal === 1 ? 'session' : 'sessioner'}`, `${antal} ${antal === 1 ? 'session' : 'sessions'}`)];
  if (sidste) dele.push(tx(`senest ${datoTekst(sidste)}`, `last ${datoTekst(sidste)}`));
  return dele.join(' · ');
}

function fejlTekst(f: FilFejl): string {
  switch (f.fejl) {
    case 'json':
      return tx('Filen er ikke gyldig JSON.', 'The file is not valid JSON.');
    case 'fremmed':
      return tx('Filen indeholder ikke data fra trænerne.', 'The file does not contain data from the trainers.');
    case 'nyere':
      return tx('Filen er fra en nyere version af appen.', 'The file is from a newer version of the app.');
    case 'ugyldig':
      return tx(`Data for ${navnPaa(f.spor)} i filen er ugyldige, så intet er ændret.`, `The ${navnPaa(f.spor)} data in the file is invalid, so nothing has changed.`);
  }
}

const datoTekst = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(getLang() === 'en' ? 'en-GB' : 'da-DK', { day: 'numeric', month: 'long', year: 'numeric' });

/** Dine data: én eksport og import for alle seks spor, og browserens faste lagring. */
export function DataScreen({ saved, onSave }: DataScreenProps) {
  const [incoming, setIncoming] = useState<SporData | null>(null);
  const [message, setMessage] = useState('');
  const [stored, setStored] = useState<Persistence | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    void persistence().then((p) => alive && setStored(p));
    return () => {
      alive = false;
    };
  }, []);

  // Fordelingssporets data er med, når der er gjort noget i sporet; appen har dem også, når intet er gemt endnu.
  const storage = lager();
  const brugt = saved.xp > 0 || saved.sessions.length > 0 || Object.keys(saved.items).length > 0;
  const aktuel: SporData = brugt ? { fordeling: saved } : {};
  const data = laesAlle(storage, aktuel);
  const med = SPORENE.filter((s) => data[s.id]);
  const sidst = senesteEksport(storage);

  function eksporter() {
    const today = eksporterAlt(aktuel, Date.now());
    setMessage(tx(`Dine data er gemt i filen kontraktbridge-${today}.json.`, `Your data has been saved in the file kontraktbridge-${today}.json.`));
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    const result = laesFil(await file.text());
    if (result.ok) {
      setIncoming(result.data);
      setMessage('');
    } else {
      setIncoming(null);
      setMessage(fejlTekst(result));
    }
  }

  function confirmImport() {
    if (!incoming) return;
    let gemt = true;
    for (const s of SPORENE) {
      const nye = incoming[s.id];
      if (!nye) continue;
      // Fordeling gemmes gennem appen, som ellers ville skrive sine gamle data oven i de nye.
      if (s.id === 'fordeling') onSave(nye as unknown as Saved);
      else gemt = s.save(storage, nye) && gemt;
    }
    setIncoming(null);
    setMessage(
      gemt
        ? tx('Dine data er importeret.', 'Your data has been imported.')
        : tx('Nogle data kunne ikke gemmes. Lagringen kan være fuld eller spærret.', 'Some data could not be saved. Storage may be full or blocked.'),
    );
  }

  return (
    <Ramme className="screen" skabelon="smal">
      <TilbageKnap />
      <header className="screen-head">
        <h1>{tx('Dine data', 'Your data')}</h1>
        <Info topic={tx('Dine data', 'Your data')}>
          {tx(
            '"Gem som fil" gemmer alle trænernes data i én fil. "Hent fra fil" viser først, hvad filen indeholder, og erstatter først dine data, når du bekræfter; en fil fra én træner erstatter kun den træners data.',
            '"Save to file" saves the data of all the trainers in one file. "Load from file" first shows what the file contains and only replaces your data when you confirm; a file from one trainer only replaces that trainer’s data.',
          )}
        </Info>
      </header>

      <section className="card" aria-labelledby="data-kopi">
        <h2 id="data-kopi">{tx('Sikkerhedskopi', 'Backup')}</h2>
        <p className="muted small">
          {tx(
            'Dine data ligger kun i denne browser på denne enhed. Én fil gemmer det hele og kan importeres på en anden enhed.',
            'Your data is stored only in this browser on this device. One file holds everything and can be imported on another device.',
          )}
        </p>
        <div className="eksport-import">
          <button type="button" className="btn primary" onClick={eksporter} disabled={med.length === 0}>
            {tx('Gem som fil', 'Save to file')}
          </button>
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
            {tx('Hent fra fil', 'Load from file')}
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          aria-label={tx('Vælg en fil med dine data', 'Choose a file with your data')}
          hidden
          onChange={(e) => {
            void readFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {message && (
          <p role="status" className="note">
            {message}
          </p>
        )}
        <p className="muted small">
          {sidst ? tx(`Seneste eksport: ${datoTekst(sidst)}.`, `Last export: ${datoTekst(sidst)}.`) : tx('Der er ikke eksporteret endnu.', 'Nothing has been exported yet.')}
        </p>
      </section>

      {incoming && (
        <section className="card" aria-labelledby="import-title">
          <h2 id="import-title">{tx('Skal filen importeres?', 'Should the file be imported?')}</h2>
          <p className="muted small">{tx('Filen erstatter dine nuværende data i de trænere, der står her.', 'The file replaces your current data in the trainers listed here.')}</p>
          <table className="summary">
            <thead>
              <tr>
                <th />
                <th scope="col">{tx('Nu', 'Now')}</th>
                <th scope="col">{tx('Filen', 'The file')}</th>
              </tr>
            </thead>
            <tbody>
              {SPORENE.filter((s) => incoming[s.id]).map((s) => (
                <tr key={s.id}>
                  <th scope="row">{navnPaa(s.id)}</th>
                  <td>{data[s.id] ? resume(data[s.id]!) : '–'}</td>
                  <td>{resume(incoming[s.id]!)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="btn" onClick={confirmImport}>
            {tx('Overskriv mine data', 'Overwrite my data')}
          </button>
          <button type="button" className="btn" onClick={() => setIncoming(null)}>
            {tx('Annullér', 'Cancel')}
          </button>
        </section>
      )}

      <section className="card" aria-labelledby="data-indhold">
        <h2 id="data-indhold">{tx('I filen', 'In the file')}</h2>
        {med.length === 0 ? (
          <p className="muted small">{tx('Der er ingen data endnu.', 'There is no data yet.')}</p>
        ) : (
          <table className="summary">
            <tbody>
              {med.map((s) => (
                <tr key={s.id}>
                  <th scope="row">{navnPaa(s.id)}</th>
                  <td>{formatInt(data[s.id]!.xp)} XP</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {stored && (
        <section className="card" aria-labelledby="data-lagring">
          <h2 id="data-lagring">{tx('Fast lagring', 'Persistent storage')}</h2>
          <p className="muted small">
            {stored === 'fast'
              ? tx('Fast lagring: ja. Browseren rydder ikke dine data af sig selv.', 'Persistent storage: yes. The browser does not clear your data by itself.')
              : stored === 'midlertidig'
                ? tx(
                    'Fast lagring: nej. Browseren kan rydde dine data, fx hvis telefonen mangler plads. En jævnlig eksport sikrer dem.',
                    'Persistent storage: no. The browser may clear your data, for example if the phone runs out of space. A regular export keeps them safe.',
                  )
                : tx('Browseren oplyser ikke, om dine data gemmes fast. En jævnlig eksport sikrer dem.', 'The browser does not say whether your data is stored permanently. A regular export keeps them safe.')}
          </p>
          {stored === 'midlertidig' && (
            <button type="button" className="btn small-btn" onClick={() => void requestPersistence().then(setStored)}>
              {tx('Bed om fast lagring', 'Ask for persistent storage')}
            </button>
          )}
        </section>
      )}
    </Ramme>
  );
}
