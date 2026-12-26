/**
 * Konge, dame og knægt i en enkel, flad stil (egne tegninger). Figurens dragt har kulørens farve; hovedpynten
 * skiller de tre ad: kongen har takket krone og skæg, damen diadem og langt hår, knægten hue med fjer.
 */
export function Billedkort({ rang, roed }: { rang: 'K' | 'Q' | 'J'; roed: boolean }) {
  return (
    <svg className={roed ? 'sp-vbillede sp-vroed' : 'sp-vbillede'} viewBox="0 0 40 62" aria-hidden="true" focusable="false">
      <rect className="bk-bund" width="40" height="62" rx="5" />
      {rang === 'Q' && <path className="bk-haar" d="M9 30Q8 14 20 14T31 30V44H9Z" />}
      {/* Skuldre og dragt */}
      <path className="bk-dragt" d="M3 62V55Q5 43 20 41Q35 43 37 55V62Z" />
      <path className="bk-guld" d="M12 43L20 55L28 43L25 42L20 49L15 42Z" />
      <circle className="bk-hud" cx="20" cy="29" r="9.5" />
      <circle className="bk-streg" cx="16.6" cy="28" r="1.2" />
      <circle className="bk-streg" cx="23.4" cy="28" r="1.2" />
      {rang === 'K' && (
        <>
          <path className="bk-haar" d="M11 30Q11 45 20 46Q29 45 29 30Q25 36 20 33Q15 36 11 30Z" />
          <path className="bk-guld" d="M9 22L8 7L14.5 13L20 4L25.5 13L32 7L31 22Z" />
          <rect className="bk-dragt" x="9" y="18" width="22" height="3.5" />
        </>
      )}
      {rang === 'Q' && (
        <>
          <path className="bk-haar" d="M10.5 26Q12 17 20 17T29.5 26Q22 25 19 20Q16 25 10.5 26Z" />
          <path className="bk-guld" d="M12 19Q13 12 16 15Q17 7 20 7T24 15Q27 12 28 19Q20 15 12 19Z" />
          <circle className="bk-dragt" cx="20" cy="12" r="1.8" />
          <path className="bk-smil" d="M17 33Q20 35 23 33" />
        </>
      )}
      {rang === 'J' && (
        <>
          <path className="bk-haar" d="M10.5 30Q9 20 15 19H25Q31 20 29.5 30Q27 22 20 22T10.5 30Z" />
          <path className="bk-dragt" d="M8 22Q9 9 22 10Q33 11 32 22Z" />
          <rect className="bk-guld" x="7" y="19.5" width="26" height="3.5" rx="1.5" />
          <path className="bk-guld" d="M26 12Q29 3 37 3Q35 11 28 14Z" />
          <path className="bk-smil" d="M17.5 33.5Q20 35.5 22.5 33.5" />
        </>
      )}
    </svg>
  );
}
