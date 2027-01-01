import { getLang } from '../../i18n';
import { Info } from '../../ui/Info';
import { KATEGORI_DATA, medMetode, metode, PROFILER, profil, profilNavn, type KategoriId, type Metode, type ProfilId } from '../model/metoder';
import type { MsSaved } from '../storage';
import { T } from './tekster';

const stort = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Navnets første ord, fx "romersk" af "romersk kald" og "Roman" af "Roman signals". */
const foersteOrd = (s: string) => s.split(' ')[0];

/**
 * Metodens navn i rullelisten, kort nok til at kunne ses helt ved 390 px (Franks svar 2, 18. nov. 2026). En metode, der
 * mod sans spilles som en anden (romersk kald), siger den anden metode og sit eget første ord mod farve, fx
 * "Lavt = kald; romersk mod farve" og på engelsk "Low = encourage; Roman v. suit" (Franks rettelse i session 4). En
 * metode, der mod farve spilles som en anden (ALA), har kun sit navn, der selv siger sans, fx "ALA mod sans". Teksterne
 * bygges af metodernes navne i metoder.json, aldrig af deres id.
 */
function metodeNavn(kategori: KategoriId, m: Metode): string {
  const tekst = (x: Metode) => (getLang() === 'en' ? x.tekstEn : x.tekst);
  if (m.sans) return stort(T.sansOgFarve(tekst(metode(kategori, m.sans)), foersteOrd(tekst(m))));
  return stort(tekst(m));
}

interface IndstillingerProps {
  saved: MsSaved;
  update(next: MsSaved): void;
}

/**
 * Indstillinger (SPEC-modspil.md, trin 2, og mock-up 4): de tre profiler som radioknapper og de syv metoder som
 * rullelister; en ændret metode gør profilen til "Egen". Desuden niveauet; sikkerhedskopien står under Dine data. Valget gemmes straks i `modspil:v1`.
 */
export function Indstillinger({ saved, update }: IndstillingerProps) {
  const en = getLang() === 'en';
  const navnPaa = (id: ProfilId | 'egen') => {
    const n = profilNavn(id);
    return en ? n.tekstEn : n.tekst;
  };

  function vaelgProfil(id: ProfilId) {
    update({ ...saved, profil: id, metoder: { ...profil(id).valg } });
  }

  function vaelgMetode(kategori: KategoriId, id: string) {
    const ny = medMetode({ id: saved.profil, valg: saved.metoder }, kategori, id);
    update({ ...saved, profil: ny.id as ProfilId | 'egen', metoder: { ...ny.valg } });
  }

  return (
    <>
      <fieldset className="card ms-profiler">
        <legend className="ms-legend">{T.profilOgMetoder}</legend>
        <p className="ms-note">{T.profilIntro}</p>
        {PROFILER.map((p) => {
          const id = p.id as ProfilId;
          return (
            <label key={id} className="ms-profil">
              <input type="radio" name="ms-profil" value={id} checked={saved.profil === id} onChange={() => vaelgProfil(id)} />{' '}
              <span className="ms-profil-tekst">
                <span className="ms-profil-navn">{navnPaa(id)}</span> <span className="ms-note">{T.profilResume[id]}</span>
              </span>
            </label>
          );
        })}
      </fieldset>

      <section className="card ms-metoder" aria-labelledby="ms-metoder-titel">
        <div className="with-info">
          <h2 id="ms-metoder-titel">{T.metoderneI(navnPaa(saved.profil))}</h2>
          <Info topic={T.metoder}>{T.hjaelp.metoder}</Info>
        </div>
        {KATEGORI_DATA.map((k) => (
          <div key={k.id} className="ms-metode">
            <label htmlFor={`ms-metode-${k.id}`}>{en ? k.tekstEn : k.tekst}</label>
            <select id={`ms-metode-${k.id}`} value={saved.metoder[k.id]} onChange={(e) => vaelgMetode(k.id, e.target.value)}>
              {k.metoder.map((m) => (
                <option key={m.id} value={m.id}>
                  {metodeNavn(k.id, m)}
                </option>
              ))}
            </select>
          </div>
        ))}
        <p className="ms-note">{T.egenNote}</p>
      </section>

      <section className="card" aria-labelledby="ms-analyse-titel">
        <h2 id="ms-analyse-titel">{T.udspil.analyse.titel}</h2>
        <p className="ms-note">{T.udspil.analyse.note}</p>
        <button
          type="button"
          role="switch"
          aria-checked={saved.analysetrin !== false}
          className="btn small-btn ms-analyse-kontakt"
          onClick={() => update({ ...saved, analysetrin: saved.analysetrin === false })}
        >
          {T.udspil.analyse.kontakt(saved.analysetrin !== false)}
        </button>
      </section>

      <section className="card">
        <div className="with-info">
          <h2>{T.niveauNu(saved.level, T.niveauNavne[saved.level])}</h2>
          <Info topic={T.niveauEmne}>{T.hjaelp.niveau}</Info>
        </div>
      </section>
    </>
  );
}
