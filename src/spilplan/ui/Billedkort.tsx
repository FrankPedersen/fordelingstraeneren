/**
 * Konge, dame og knægt i 1920-stil (art deco, egne tegninger; Franks valg 26. december 2026). Figurerne ses i profil
 * mod venstre, så ansigtet er synligt, når det næste kort overlapper. Dragten har kulørens farve; kongen har trinformet
 * krone og skæg, damen pagehår, pandebånd og fjer, og knægten er piccolo med hue og hagerem.
 */
const STRAALER = Array.from({ length: 13 }, (_, i) => {
  const vinkel = (Math.PI * i) / 12;
  return `M28 58L${(28 - 70 * Math.cos(vinkel)).toFixed(1)} ${(58 - 70 * Math.sin(vinkel)).toFixed(1)}`;
}).join('');

const PERLER: [number, number][] = [
  [24, 70],
  [26, 73.5],
  [29, 76],
  [32.6, 77],
  [36, 75.6],
  [38.6, 72.6],
];

function Ansigt({ mund = true }: { mund?: boolean }) {
  return (
    <>
      <path className="bk-hud" d="M34 26H18L17.5 35L12 43.5L16 45L15 48L16.2 49.6L15.4 52L17 54Q16.5 59 20 60.5L27 60V72H40V40Z" />
      <path className="bk-sort" d="M16.6 38.5L24 36.4L22.6 39.6Z" />
      <path className="bk-sort-streg" d="M17 34.6L25 32.8" />
      {mund && <path className="bk-mund" d="M15 48L19.5 48.6L20 49.8L15.4 52L16.2 49.7Z" />}
    </>
  );
}

function Konge() {
  return (
    <>
      <path className="bk-dragt" d="M0 90V80L14 72L27 66H42L60 74V90Z" />
      <path className="bk-guld" d="M40 66L60 74V79L38 70Z" />
      <path className="bk-guld-streg" d="M44 78V90M50 80V90M56 82V90" />
      <Ansigt mund={false} />
      <path className="bk-sort" d="M30 27H45V62L38 68L34 60L31 46Z" />
      <path className="bk-sort" d="M13 47.4L21 45.6L31 44L37 60L33 74L27 84L21 78L17 66L15.6 54L19 51Z" />
      <path className="bk-guld-streg" d="M20.5 55L22.5 76M25 53L27 81M29.5 52L31 74" />
      <path className="bk-mund" d="M15.6 50.2L20.4 49.6L20 51.6L15.7 52.6Z" />
      <path className="bk-dragt" d="M15 21H47V28H15Z" />
      <path className="bk-guld" d="M14 24.6H48V29H14Z" />
      <path className="bk-guld" d="M15 21V11H19V7H25V3H29L31 0L33 3H37V7H43V11H47V21Z" />
      <path className="bk-dragt-streg" d="M19 21V12M25 21V8M31 21V4M37 21V8M43 21V12" />
    </>
  );
}

function Dame() {
  return (
    <>
      <path className="bk-dragt" d="M0 90L10 76L27 68H40L56 76L62 90Z" />
      <path className="bk-guld-streg" d="M16 73L28 90L43 70" />
      <Ansigt />
      <path className="bk-sort" d="M17.6 31Q19 17 33 16.5Q48 17 48 35V55Q41 60 36 57Q35 50 24.5 49.5Q31 45 30.5 33Z" />
      <path className="bk-guld" d="M16.8 24.5L48.4 28.6V33.4L16.6 29.4Z" />
      <path className="bk-dragt" d="M37 27Q29 12 38 2Q47 12 41.5 28Z" />
      <path className="bk-guld-streg" d="M38 4Q37 16 39.4 27" />
      <circle className="bk-sten" cx="39.4" cy="30.2" r="3.4" />
      <path className="bk-guld-streg" d="M31 56V63" />
      <path className="bk-guld" d="M31 62L33.4 66L31 70L28.6 66Z" />
      {PERLER.map(([x, y]) => (
        <circle key={x} className="bk-perle" cx={x} cy={y} r="1.7" />
      ))}
    </>
  );
}

function Knaegt() {
  return (
    <>
      <path className="bk-dragt" d="M0 90L8 77L25 69H42L55 76L62 90Z" />
      <path className="bk-guld" d="M22 66H42V71.5H21Z" />
      <path className="bk-guld-streg" d="M24 72V90M36 72V90" />
      {[77, 83, 89].map((y) => (
        <circle key={y} className="bk-guld" cx="30" cy={y} r="1.9" />
      ))}
      <Ansigt />
      <path className="bk-sort" d="M29 27H45L45.6 44L40 56L38 43L31 41Z" />
      <path className="bk-hud" d="M33 40Q38 38 37.6 43T33.6 47Z" />
      <path className="bk-sort-streg" d="M33 27L30 50L21 60.6" />
      <path className="bk-dragt" d="M17 25L20 9L46 13L47 29Z" />
      <path className="bk-guld" d="M16.4 23.4L47 27V31L15.8 27.4Z" />
      <path className="bk-guld" d="M19.8 9L46 12.6V15.4L19.4 11.8Z" />
      <circle className="bk-guld" cx="31" cy="8" r="2.4" />
      <path className="bk-guld-streg" d="M25 13V24M31 14V25M37 15V26" />
    </>
  );
}

const FIGUR = { K: Konge, Q: Dame, J: Knaegt };

export function Billedkort({ rang, roed }: { rang: 'K' | 'Q' | 'J'; roed: boolean }) {
  const Figur = FIGUR[rang];
  return (
    <svg className={roed ? 'sp-vbillede sp-vroed' : 'sp-vbillede'} viewBox="0 0 60 90" aria-hidden="true" focusable="false">
      <rect className="bk-bund" width="60" height="90" />
      <path className="bk-straaler" d={STRAALER} />
      <Figur />
      <rect className="bk-ramme" x="0.8" y="0.8" width="58.4" height="88.4" />
    </svg>
  );
}
