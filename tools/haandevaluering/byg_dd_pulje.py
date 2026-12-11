"""Puljen med dobbeltdummy-facit pr. fordeling (SPEC-haandevaluering-v2.md, trin G1).

    python tools/haandevaluering/byg_dd_pulje.py                 skriver src/haandevaluering/content/dd-pulje.json
    python tools/haandevaluering/byg_dd_pulje.py --antal 40      en lille prøve (til en anden mappe med --ud)
    python tools/haandevaluering/byg_dd_pulje.py --sammenlign    skriver src/haandevaluering/content/dd-sammenlign.json (opgave 8)

Fordelingerne er Nord og Syd fra bridge-models `fit_deals.csv` (kopi i tools/haandevaluering/raa/; 11.168 par med 8+
majorfit). CSV-filen har kun Nord og Syd, så dens stik hører til en Øst-Vest-fordeling, der ikke er gemt og ikke kan
regnes igen. Derfor deles Øst og Vest her ud fra resten af kortene med en seedet tilfældig række (seedet er rækkens id),
og stikkene regnes med Bo Haglunds DDS via endplay: hver pulje-post har altså alle fire hænder og et tal, der kan
regnes igen. Stikkene er det bedste af Nords og Syds spil i trumffarven (Nord–Syd, ingen kontrakt eller meldinger).

Udvalget: for hver af grænserne 25 (udgang) og 31 (lilleslem) vælges 300 par, hvis point med den normale model
(`sp_bord3`, SPEC-modelvalg.md) ligger inden for ±2 af grænsen, som i opgave 4. En femtedel (60) er par, hvor modellens
kontrakt (med nøglekortreglen) ikke er dobbeltdummy-resultatet; resten er par, hvor de er enige. Er der for få af det ene
slags, fyldes der op med det andet, og det står i rapporten. Rækkefølgen i puljen er sorteret efter id.
"""
import argparse
import csv
import json
import random
import sys
from pathlib import Path

HER = Path(__file__).resolve().parent
REPO = HER.parent.parent
sys.path.insert(0, str(REPO / "tools" / "udspil"))

from dds import fra_pbn, pbn_haand  # noqa: E402

CSV = HER / "raa" / "fit_deals.csv"
UD = REPO / "src" / "haandevaluering" / "content" / "dd-pulje.json"

HP = {12: 4, 11: 3, 10: 2, 9: 1}  # A K D B som rang 12 11 10 9
STOETTE = {0: 5, 1: 3, 2: 1}
GRAENSER = {"udgang": 25, "lilleslem": 31, "storeslem": 35}
VINDUE = 2
PR_GRAENSE = 300
FEJL_ANDEL = 60
TRUMF = {"S": 0, "H": 1}


def laengder(hand: list) -> list:
    return [sum(1 for c in hand if c // 13 == s) for s in range(4)]


def hp(hand: list) -> int:
    return sum(HP.get(c % 13, 0) for c in hand)


def kortfarve(hand: list, trumf: int) -> int:
    return sum(STOETTE.get(l, 0) for s, l in enumerate(laengder(hand)) if s != trumf)


def normale_point(nord: list, syd: list, trumf: int) -> int:
    """Parrets point med den normale model: hp og bordets støttepoint, kun med mindst 3 trumf (normalmodel.ts)."""
    n, s = laengder(nord)[trumf], laengder(syd)[trumf]
    kn, ks = kortfarve(nord, trumf), kortfarve(syd, trumf)
    bord = "N" if n < s else "S" if s < n else "N" if kn >= ks else "S"
    tr, kf = (n, kn) if bord == "N" else (s, ks)
    return hp(nord) + hp(syd) + (kf if tr >= 3 else 0)


def noeglekort_mangler(nord: list, syd: list, trumf: int) -> int:
    es = sum(1 for c in nord + syd if c % 13 == 12)
    konge = any(c // 13 == trumf and c % 13 == 11 for c in nord + syd)
    return 4 - es + (0 if konge else 1)


def modellens_kontrakt(point: int, mangler: int) -> str:
    if point >= GRAENSER["storeslem"] and mangler <= 0:
        return "grand"
    if point >= GRAENSER["lilleslem"] and mangler <= 1:
        return "slam"
    if point >= GRAENSER["udgang"]:
        return "game"
    return "partscore"


def kontrakt_af_stik(stik: int) -> str:
    return "grand" if stik >= 13 else "slam" if stik >= 12 else "game" if stik >= 10 else "partscore"


def oest_vest(id_: str, nord: list, syd: list) -> tuple:
    rest = sorted(set(range(52)) - set(nord) - set(syd))
    random.Random(id_).shuffle(rest)
    return sorted(rest[:13]), sorted(rest[13:])


FORDELINGER = 50


def stik_for(args: tuple) -> list:
    """Nord-Syds stik i trumffarven i hver af de 50 Øst-Vest-fordelinger; fordelingen af tallene (14 felter)."""
    from endplay.dds import solve_board
    from endplay.types import Deal, Denom, Player

    id_, nord, syd, trumf = args
    antal = [0] * 14
    for k in range(FORDELINGER):
        oest, vest = oest_vest(f"{id_}:{k}", nord, syd)
        best = 0
        # Nord som spilfører med Øst i udspil, Syd som spilfører med Vest i udspil: 13 minus modspillets bedste.
        for udspil in (Player.east, Player.west):
            d = Deal.from_pbn("N:" + " ".join(pbn_haand(h) for h in (nord, oest, syd, vest)))
            d.trump = Denom.spades if trumf == "S" else Denom.hearts
            d.first = udspil
            best = max(best, 13 - max(score for _, score in solve_board(d)))
        antal[best] += 1
    return antal


def kontrakt_af_fordeling(antal: list) -> str:
    """Den højeste kontrakt, der holder i mindst halvdelen af fordelingerne."""
    holder = lambda fra: 2 * sum(antal[fra:]) >= sum(antal)  # noqa: E731
    return "grand" if holder(13) else "slam" if holder(12) else "game" if holder(10) else "partscore"


def zar(hand: list) -> int:
    """ZP = hp + kontroller (es 2, konge 1) + (a + b) + (a - d) (MODEL.md 5)."""
    es = sum(1 for c in hand if c % 13 == 12)
    konger = sum(1 for c in hand if c % 13 == 11)
    a, b, _, d = sorted(laengder(hand), reverse=True)
    return hp(hand) + 2 * es + konger + a + b + (a - d)


HP_UDGANG, ZAR_UDGANG = 23, 52  # p-model.json: hcpMetode.udgang og zar.udgang
SAMMENLIGN = REPO / "src" / "haandevaluering" / "content" / "dd-sammenlign.json"


def sammenlign(a) -> None:
    """Puljen til opgave 8: par, hvor hp (udgang fra 23) og Zar (fra 52) er uenige om udgang, med dobbeltdummy-facit.

    Kun par, hvor udgangen holder i højst 20 eller mindst 30 af 50 fordelinger (så der er et klart svar), og hvor lilleslem
    højst holder i 24: opgaven kender kun udgang og delkontrakt. Halvdelen har udgang som facit og halvdelen delkontrakt.
    """
    from multiprocessing import Pool

    raekker = list(csv.DictReader(open(CSV, encoding="utf-8")))
    indeks = []
    for i, r in enumerate(raekker):
        nord, syd = fra_pbn(r["nord"]), fra_pbn(r["syd"])
        if (hp(nord) + hp(syd) >= HP_UDGANG) != (zar(nord) + zar(syd) >= ZAR_UDGANG):
            indeks.append(i)
    print("kandidater (hp og Zar uenige):", len(indeks))
    random.Random("udvalg:sammenlign").shuffle(indeks)
    halv = a.antal_sammenlign // 2
    udgang, delkontrakt, pos = [], [], 0
    with Pool() as pool:
        while pos < len(indeks) and (len(udgang) < halv or len(delkontrakt) < halv):
            opgaver = [(f"fit:{i}", fra_pbn(raekker[i]["nord"]), fra_pbn(raekker[i]["syd"]), raekker[i]["trumffarve"]) for i in indeks[pos: pos + 100]]
            for (id_, nord, syd, t), ant in zip(opgaver, pool.map(stik_for, opgaver, chunksize=4)):
                game, slam = sum(ant[10:]), sum(ant[12:])
                if slam >= 25 or 20 < game < 30:
                    continue
                post = {"id": id_, "gruppe": "sammenlign", "trumf": t, "nord": pbn_haand(nord), "syd": pbn_haand(syd), "fordeling": ant}
                (udgang if game >= 30 else delkontrakt).append(post)
            pos += 100
            print(f"  {pos} regnet: udgang {len(udgang)}, delkontrakt {len(delkontrakt)}", flush=True)
    pulje = sorted(udgang[:halv] + delkontrakt[:halv], key=lambda p: int(p["id"].split(":")[1]))
    from importlib.metadata import version

    ud = {
        "kilde": "tools/haandevaluering/byg_dd_pulje.py --sammenlign på bridge-model/data/fit_deals.csv; Øst og Vest 50 gange fra seed; stik med DDS",
        "dds": f"endplay {version('endplay')}",
        "hpUdgang": HP_UDGANG,
        "zarUdgang": ZAR_UDGANG,
        "oestVestFordelinger": FORDELINGER,
        "fordelinger": pulje,
    }
    a.ud_sammenlign.parent.mkdir(parents=True, exist_ok=True)
    a.ud_sammenlign.write_text(json.dumps(ud, ensure_ascii=False, separators=(",", ":")).replace('},{"id"', '},\n{"id"') + "\n", encoding="utf-8")
    print("skrevet:", a.ud_sammenlign, len(pulje), "par")


def main() -> None:
    from multiprocessing import Pool

    ap = argparse.ArgumentParser()
    ap.add_argument("--antal", type=int, default=PR_GRAENSE, help="par pr. grænse (standard 300)")
    ap.add_argument("--traek", type=int, default=400, help="par pr. grænse, der regnes igennem (standard 400)")
    ap.add_argument("--ud", type=Path, default=UD)
    ap.add_argument("--sammenlign", action="store_true", help="puljen til opgave 8 i stedet for opgave 4")
    ap.add_argument("--antal-sammenlign", type=int, default=200)
    ap.add_argument("--ud-sammenlign", type=Path, default=SAMMENLIGN)
    a = ap.parse_args()
    if a.sammenlign:
        return sammenlign(a)
    fejl_antal = round(a.antal * FEJL_ANDEL / PR_GRAENSE)

    raekker = list(csv.DictReader(open(CSV, encoding="utf-8")))
    kandidater = {25: [], 31: []}
    for i, r in enumerate(raekker):
        nord, syd = fra_pbn(r["nord"]), fra_pbn(r["syd"])
        p = normale_point(nord, syd, TRUMF[r["trumffarve"]])
        for g in kandidater:
            if abs(p - g) <= VINDUE:
                kandidater[g].append(i)
    print("kandidater:", {g: len(v) for g, v in kandidater.items()})

    pulje, rapport = [], []
    with Pool() as pool:
        for g, indeks in kandidater.items():
            rng = random.Random(f"udvalg:{g}")
            rng.shuffle(indeks)
            enige, uenige = [], []
            pos, bid = 0, a.traek
            while pos < len(indeks) and (len(enige) < a.antal - fejl_antal or len(uenige) < fejl_antal):
                opgaver = []
                for i in indeks[pos: pos + bid]:
                    r = raekker[i]
                    opgaver.append((f"fit:{i}", fra_pbn(r["nord"]), fra_pbn(r["syd"]), r["trumffarve"]))
                antal = pool.map(stik_for, opgaver, chunksize=4)
                for (id_, nord, syd, t), ant in zip(opgaver, antal):
                    modell = modellens_kontrakt(normale_point(nord, syd, TRUMF[t]), noeglekort_mangler(nord, syd, TRUMF[t]))
                    post = {"id": id_, "gruppe": g, "trumf": t, "nord": pbn_haand(nord), "syd": pbn_haand(syd), "fordeling": ant}
                    (enige if modell == kontrakt_af_fordeling(ant) else uenige).append(post)
                pos += bid
                bid = 50  # derefter trækkes der 50 par ad gangen, til begge kvoter er fyldt
            tag_uenige = uenige[:fejl_antal]
            tag_enige = enige[: a.antal - fejl_antal]
            rest = (uenige[len(tag_uenige):] + enige[len(tag_enige):])[: a.antal - len(tag_uenige) - len(tag_enige)]
            rapport.append((g, len(enige), len(uenige), len(tag_enige), len(tag_uenige), len(rest)))
            pulje.extend(tag_uenige + tag_enige + rest)

    pulje.sort(key=lambda p: (p["gruppe"], int(p["id"].split(":")[1])))
    from importlib.metadata import version

    ud = {
        "kilde": "tools/haandevaluering/byg_dd_pulje.py på bridge-model/data/fit_deals.csv (Nord og Syd); Øst og Vest 50 gange fra seed; stik med DDS",
        "dds": f"endplay {version('endplay')}",
        "graenser": [25, 31],
        "vindue": VINDUE,
        "oestVestFordelinger": FORDELINGER,
        "fordelinger": pulje,
    }
    a.ud.parent.mkdir(parents=True, exist_ok=True)
    a.ud.write_text(json.dumps(ud, ensure_ascii=False, separators=(",", ":")).replace('},{"id"', '},\n{"id"') + "\n", encoding="utf-8")
    for g, e, u, te, tu, r in rapport:
        print(f"grænse {g}: regnet {e + u} par (enige {e}, uenige {u}); valgt enige {te}, uenige {tu}, opfyldt med {r}")
    print("skrevet:", a.ud, len(pulje), "par")


if __name__ == "__main__":
    main()
