"""Én farve for sig (SPEC-spilplan.md, Bogens regel som facit, og trin 1, Generatoren).

En farve er Nords og Syds valører (2–14, E = 14). Modparten har resten af farvens 13 kort. Forbindelserne er
ubegrænsede: spilføreren spiller ud fra den hånd, han vil, og modspillet spiller aldrig farven (som i Farvebehandlings
bank). Hver farve regnes for sig, så en modspiller, der ikke kan bekende, kaster af.

- `sikre_stik`: definition 1 (sans): stikkene fra toppen i træk uden at afgive stikket, i den værste sidning.
- `garanterede_stik`: G i definition 2 (farve): flest stik, en linje giver i alle sidninger. Regnes som et spil med
  fuld information, hvor modparten først fordeler et kort, når det spilles (eller en modspiller ikke kan bekende). Det
  er det samme som den bedste linjes garanti mod alle sidninger, fordi spilføreren kun ser de spillede kort.
- `stikfordeling`: dobbeltdummy pr. sidning (spilføreren kender sidningen) med sidningens chance a priori. Kun til
  generatorens filter for kilder; chancerne i facit regnes i trin 2 med Farvebehandlings løser.

Tilstanden i spillene er farvens resterende kort fra laveste til højeste som én streng med ejeren af hvert kort:
N og S (parret), O (modpartens kort, endnu ikke fordelt) eller V og Ø (modpartens kort i en kendt sidning). Kun
rækkefølgen tæller, så strengen er kanonisk. Ligeværdige kort (nabokort hos samme ejer) prøves kun én gang.
"""
from functools import lru_cache
from math import comb

VALOERER = range(2, 15)
#: Den, der spiller ud, makkeren og modspillerne på 2. og 4. plads (med uret: N, Ø, S, V).
RAEKKEFOELGE = (("N", "S", "Ø", "V"), ("S", "N", "V", "Ø"))


def streng(nord, syd, vest=None) -> str:
    """Farvens kort fra 2 til E med ejeren: N, S og O, eller V og Ø, når Vests kort er givet."""
    n, s = set(nord), set(syd)
    if n & s:
        raise ValueError(f"Samme kort hos Nord og Syd: {sorted(n & s)}")
    ud = []
    for v in VALOERER:
        if v in n:
            ud.append("N")
        elif v in s:
            ud.append("S")
        elif vest is None:
            ud.append("O")
        else:
            ud.append("V" if v in vest else "Ø")
    return "".join(ud)


def _repraesentanter(s: str, ejer: str, spillet: tuple) -> list:
    """Indeks for det laveste kort i hver række af ligeværdige kort hos `ejer` (spillede kort i stikket skiller)."""
    ud = []
    forrige = False
    for i, c in enumerate(s):
        her = c == ejer and i not in spillet
        if her and not forrige:
            ud.append(i)
        forrige = her
    return ud


def _efter_stik(s: str, spillet: tuple) -> str:
    return "".join(c for i, c in enumerate(s) if i not in spillet)


def _vundet(s: str, spillet: tuple) -> int:
    return 1 if s[max(spillet)] in "NS" else 0


# ---------------------------------------------------------------- sikre stik (sans, definition 1)

def sikre_stik(nord, syd) -> int:
    """Stik fra toppen i træk uden at afgive stikket i den værste sidning af modpartens kort (definition 1).

    Hver sidning gennemløbes. Modparten lægger altid sit laveste kort, så dens højeste kort holder længst. Efter k runder
    er modpartens højeste kort derfor højeste kort hos en modspiller med flere end k kort, og en runde er sikker, når
    parrets højeste kort i runden er over det. Parret lægger ét kort fra hver hånd, der har kort, og vælger dem, så flest
    runder i træk er sikre.
    """
    n, s = tuple(sorted(nord)), tuple(sorted(syd))
    if not n and not s:
        return 0
    modpart = [v for v in VALOERER if v not in n and v not in s]
    vaerst = None
    for M in sorted({_hoejeste_ude(modpart, maske) for maske in range(1 << len(modpart))}):
        k = _kassering(n, s, M, 0)
        vaerst = k if vaerst is None else min(vaerst, k)
    return vaerst


def _hoejeste_ude(modpart: list, maske: int) -> tuple:
    """Modpartens højeste kort efter 0, 1, …, 13 runder i sidningen (Vest har kortene i masken), 0 = ingen kort."""
    vest = [v for i, v in enumerate(modpart) if maske >> i & 1]
    oest = [v for i, v in enumerate(modpart) if not maske >> i & 1]
    return tuple(max(vest[-1] if len(vest) > k else 0, oest[-1] if len(oest) > k else 0) for k in range(14))


@lru_cache(maxsize=None)
def _kassering(n: tuple, s: tuple, M: tuple, k: int) -> int:
    """Flest sikre runder i træk fra runde k, når modpartens højeste kort før runde j er M[j]."""
    if not n and not s:
        return 0
    bedst = 0
    for a in _kandidater(n, M[k]):
        for b in _kandidater(s, M[k]):
            if max(a or 0, b or 0) > M[k]:
                bedst = max(bedst, 1 + _kassering(_uden(n, a), _uden(s, b), M, k + 1))
    return bedst


def _kandidater(haand: tuple, graense: int) -> list:
    """Det laveste kort og det laveste kort over grænsen; et andet kort er aldrig bedre (højere kort er mindst lige gode)."""
    if not haand:
        return [None]
    vindere = [v for v in haand if v > graense]
    return sorted({haand[0], *(vindere[:1])})


def _uden(haand: tuple, kort) -> tuple:
    if kort is None:
        return haand
    i = haand.index(kort)
    return haand[:i] + haand[i + 1:]


# ---------------------------------------------------------------- garanterede stik (farve, G i definition 2)

def garanterede_stik(nord, syd, runder: int = 13) -> int:
    """Flest stik, parret kan sikre sig mod alle sidninger og alt modspil i farvens første `runder` runder (definition 2)."""
    return _garanti(streng(nord, syd), False, False, runder)


@lru_cache(maxsize=None)
def _garanti(s: str, vest_renonce: bool, oest_renonce: bool, runder: int) -> int:
    """Spillets værdi i stik. Modparten vælger, hvem af dem der lægger hvert af sine kort, og hvornår en af dem ikke kan bekende."""
    if runder == 0 or ("N" not in s and "S" not in s):
        return 0
    if "O" not in s:
        return min(max(s.count("N"), s.count("S")), runder)
    renonce = {"V": vest_renonce, "Ø": oest_renonce}
    bedst = 0
    for leder, makker, anden, fjerde in RAEKKEFOELGE:
        if leder not in s:
            continue
        for a in _repraesentanter(s, leder, ()):
            v2 = 99
            for b, r2 in _forsvar_lazy(s, anden, (a,), renonce):
                sp2 = (a,) if b is None else (a, b)
                v3 = -1
                for c in _repraesentanter(s, makker, sp2) or [None]:
                    sp3 = sp2 if c is None else sp2 + (c,)
                    v4 = 99
                    for d, r4 in _forsvar_lazy(s, fjerde, sp3, r2):
                        sp4 = sp3 if d is None else sp3 + (d,)
                        rest = _efter_stik(s, sp4)
                        tom = "O" not in rest
                        v = _vundet(s, sp4) + _garanti(rest, r4["V"] and not tom, r4["Ø"] and not tom, runder - 1)
                        v4 = min(v4, v)
                    v3 = max(v3, v4)
                v2 = min(v2, v3)
            bedst = max(bedst, v2)
    return bedst


def _forsvar_lazy(s: str, hvem: str, spillet: tuple, renonce: dict) -> list:
    """Modspillerens valg: et af modpartens kort, der ikke er spillet, eller at han ikke kan bekende.

    Han kan ikke bekende, når der ikke er flere kort ude, og han må kun vise renonce, når makkeren ikke allerede har gjort
    det (ellers sidder alle kortene, der er ude, hos ham).
    """
    andre = "Ø" if hvem == "V" else "V"
    if renonce[hvem]:
        return [(None, renonce)]
    kort = _repraesentanter(s, "O", spillet)
    if not kort:
        return [(None, renonce)]
    ud = [(k, renonce) for k in kort]
    if not renonce[andre]:
        ud.append((None, {**renonce, hvem: True}))
    return ud


# ---------------------------------------------------------------- dobbeltdummy pr. sidning (generatorens filter)

@lru_cache(maxsize=None)
def _dd(s: str) -> int:
    """Parrets stik i farven med åbne kort (Vest og Østs kort er kendt), begge sider spiller bedst."""
    if "N" not in s and "S" not in s:
        return 0
    if "V" not in s and "Ø" not in s:
        return max(s.count("N"), s.count("S"))
    bedst = 0
    for leder, makker, anden, fjerde in RAEKKEFOELGE:
        if leder not in s:
            continue
        for a in _repraesentanter(s, leder, ()):
            v2 = 99
            for b in _repraesentanter(s, anden, (a,)) or [None]:
                sp2 = (a,) if b is None else (a, b)
                v3 = -1
                for c in _repraesentanter(s, makker, sp2) or [None]:
                    sp3 = sp2 if c is None else sp2 + (c,)
                    v4 = 99
                    for d in _repraesentanter(s, fjerde, sp3) or [None]:
                        sp4 = sp3 if d is None else sp3 + (d,)
                        v4 = min(v4, _vundet(s, sp4) + _dd(_efter_stik(s, sp4)))
                    v3 = max(v3, v4)
                v2 = min(v2, v3)
            bedst = max(bedst, v2)
    return bedst


#: Antallet af hænder til Vest og Øst i alt: C(26, 13). En sidning med w af modpartens m kort hos Vest har vægten
#: C(26 − m, 13 − w) (de ledige pladser til de andre farvers kort), så vægtene summer til NAEVNER.
NAEVNER = comb(26, 13)


@lru_cache(maxsize=None)
def stikfordeling(nord: tuple, syd: tuple) -> tuple:
    """Vægten (a priori, ud af NAEVNER) af de sidninger, hvor parret får 0, 1, …, 13 stik med dobbeltdummy."""
    modpart = [v for v in VALOERER if v not in nord and v not in syd]
    m = len(modpart)
    vaegt = [0] * 14
    for maske in range(1 << m):
        vest = {v for i, v in enumerate(modpart) if maske >> i & 1}
        vaegt[_dd(streng(nord, syd, vest))] += comb(26 - m, 13 - len(vest))
    if sum(vaegt) != NAEVNER:
        raise AssertionError("Sidningernes vægte summer ikke til C(26, 13)")
    return tuple(vaegt)


def chance_mindst(nord, syd, stik: int) -> tuple:
    """Chancen (tæller, NAEVNER) for mindst `stik` stik med dobbeltdummy."""
    return sum(stikfordeling(tuple(sorted(nord)), tuple(sorted(syd)))[stik:]), NAEVNER
