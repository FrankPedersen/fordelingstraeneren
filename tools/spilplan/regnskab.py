"""Regnskabet for Nords og Syds hænder og kravene til opgaverne (SPEC-spilplan.md, Bogens regel som facit og trin 1).

Et kort er et tal 0–51 som i src/domain/cards.ts: farven er kort // 13 i ordenen ♠♥♦♣, valøren kort % 13 + 2 (E = 14).

Sans (3NT): sikre stik pr. farve (definition 1); underskud = 9 − sikre stik.
Farve (4♥/4♠): trumfen er den længste major (ved lige ♠), trumfhånden den hånd med flest trumf (ved lige Syd). Tabere pr.
farve = m − G_m med m = min(L, 3), L = trumfhåndens længde og G_m = de garanterede stik i farvens første m runder
(definition 2);
underskud = tabere − 3.

Kilderne regnes kun som filter til opgave 3 (definition 4 gælder facit, som regnes i trin 2 med Farvebehandlings løser):
- sans: farven giver mindst sikre stik + 1 med dobbeltdummy i mindst 20 % af sidningerne;
- farve: farven giver mindst (L − farvens tabere) + 1 stik med dobbeltdummy i mindst 20 % af sidningerne (en taber
  mindre eller et afkast), eller trumfning i den korte trumfhånd: en sidefarve med tabere, hvor den korte trumfhånd har
  færre kort end trumfhånden og mindst én trumf; trumfningerne i farven er min(tabere i runderne efter den korte
  trumfhånds længde, den korte trumfhånds trumf).
"""
from farve import chance_mindst, garanterede_stik, sikre_stik

FARVER = ("S", "H", "D", "C")
SPAR, HJERTER = 0, 1
#: Chancen, en kilde mindst skal have for et ekstra stik: 20 % (Franks svar 5).
KILDE_PROCENT = 20


def valoerer(haand, f: int) -> list:
    return sorted(c % 13 + 2 for c in haand if c // 13 == f)


def laengder(haand) -> list:
    return [sum(1 for c in haand if c // 13 == f) for f in range(4)]


def hp(haand) -> int:
    """Honnørpoint: E 4, K 3, D 2, B 1."""
    return sum(max(0, c % 13 + 2 - 10) for c in haand)


def _kilde_dd(nord_v, syd_v, stik: int) -> bool:
    """Giver farven mindst `stik` stik med dobbeltdummy i mindst KILDE_PROCENT % af sidningerne?"""
    if stik > 13 or (not nord_v and not syd_v):
        return False
    taeller, naevner = chance_mindst(nord_v, syd_v, stik)
    return 100 * taeller >= KILDE_PROCENT * naevner


def sans(nord, syd) -> dict:
    """Regnskabet i 3NT: sikre stik pr. farve, i alt, underskuddet og kilderne (generatorens filter).

    Kilderne regnes kun ved underskud 1 (opgave 3); ellers er de None.
    """
    pr_farve = [sikre_stik(valoerer(nord, f), valoerer(syd, f)) for f in range(4)]
    sikre = sum(pr_farve)
    kilder = None
    if sikre == 8:
        kilder = [FARVER[f] for f in range(4) if _kilde_dd(valoerer(nord, f), valoerer(syd, f), pr_farve[f] + 1)]
    return {"sikre": pr_farve, "iAlt": sikre, "underskud": 9 - sikre, "kilder": kilder}


def trumffarve(nord, syd):
    """Trumfen: den major, parret har flest kort i (ved lige ♠), når den har mindst 8 kort, ellers None."""
    ln, ls = laengder(nord), laengder(syd)
    spar, hjerter = ln[SPAR] + ls[SPAR], ln[HJERTER] + ls[HJERTER]
    t = SPAR if spar >= hjerter else HJERTER
    return t if ln[t] + ls[t] >= 8 else None


def farvekontrakt(nord, syd, t: int) -> dict:
    """Regnskabet i 4♥/4♠ med trumf t: trumfhånden, tabere pr. farve, i alt, underskuddet og kilderne (filter)."""
    ln, ls = laengder(nord), laengder(syd)
    trumfhaand = "N" if ln[t] > ls[t] else "S"
    lang, kort = (ln, ls) if trumfhaand == "N" else (ls, ln)
    tabere, garanti = [], []
    for f in range(4):
        m = min(lang[f], 3)
        # G (hele farven) er kildernes; taberne tæller kun de garanterede stik i de første m runder.
        garanti.append(garanterede_stik(valoerer(nord, f), valoerer(syd, f)) if lang[f] else 0)
        tabere.append(m - garanterede_stik(valoerer(nord, f), valoerer(syd, f), m) if m else 0)
    i_alt = sum(tabere)

    kort_trumf = kort[t]
    trumfninger = []
    for f in range(4):
        n = 0
        if f != t and tabere[f] > 0 and kort[f] < lang[f] and kort_trumf > 0:
            n = min(tabere[f], max(0, min(lang[f], 3) - kort[f]), kort_trumf)
        trumfninger.append(n)

    kilder = None
    if i_alt == 4:
        kilder = [FARVER[f] for f in range(4)
                  if trumfninger[f] > 0 or _kilde_dd(valoerer(nord, f), valoerer(syd, f), lang[f] - tabere[f] + 1)]
    return {
        "trumf": FARVER[t],
        "trumfhaand": trumfhaand,
        "garanti": garanti,
        "tabere": tabere,
        "iAlt": i_alt,
        "underskud": i_alt - 3,
        "trumfninger": trumfninger,
        "kilder": kilder,
    }


# ---------------------------------------------------------------- kravene (trin 1, Generatoren)

def krav_sans(nord, syd):
    """Regnskabet, når hænderne opfylder kravene til 3NT, ellers None.

    Ingen 8-korts majorfit, 24–28 hp tilsammen, ingen hånd med singleton eller renonce og 6–9 sikre stik.
    """
    ln, ls = laengder(nord), laengder(syd)
    if not 24 <= hp(nord) + hp(syd) <= 28:
        return None
    if ln[SPAR] + ls[SPAR] >= 8 or ln[HJERTER] + ls[HJERTER] >= 8:
        return None
    if min(ln) < 2 or min(ls) < 2:
        return None
    r = sans(nord, syd)
    return r if 6 <= r["iAlt"] <= 9 else None


def krav_farve(nord, syd):
    """Regnskabet, når hænderne opfylder kravene til 4♥/4♠, ellers None.

    8+ korts fit i ♥ eller ♠ (den længste major er trumf; ved lige ♠), 22–28 hp tilsammen og 3–6 tabere i trumfhånden.
    """
    if not 22 <= hp(nord) + hp(syd) <= 28:
        return None
    t = trumffarve(nord, syd)
    if t is None:
        return None
    r = farvekontrakt(nord, syd, t)
    return r if 3 <= r["iAlt"] <= 6 else None


def regnskab(kontrakt: str, nord, syd) -> dict:
    """Regnskabet for kontrakttypen ("3NT" eller "4M") uden kravene (til de faste opgaver)."""
    if kontrakt == "3NT":
        return sans(nord, syd)
    t = trumffarve(nord, syd)
    if t is None:
        raise ValueError("Ingen 8-korts majorfit")
    return farvekontrakt(nord, syd, t)


def opgave3(r: dict) -> bool:
    """Kan hånden bruges til opgave 3 (Find kilden)? Underskud 1 og mindst én kilde."""
    return r["underskud"] == 1 and bool(r["kilder"])
