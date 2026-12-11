"""Puljen med dobbeltdummy-facit pr. fordeling (SPEC-haandevaluering-v2.md, trin G1).

    python tools/haandevaluering/byg_dd_pulje.py                 skriver src/haandevaluering/content/dd-pulje.json
    python tools/haandevaluering/byg_dd_pulje.py --antal 40      en lille prøve (til en anden mappe med --ud)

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


def dobbeltdummy(nord: list, oest: list, syd: list, vest: list, trumf: str) -> int:
    from endplay.dds import calc_dd_table
    from endplay.types import Deal, Denom, Player

    d = Deal.from_pbn("N:" + " ".join(pbn_haand(h) for h in (nord, oest, syd, vest)))
    tabel = calc_dd_table(d)
    denom = Denom.spades if trumf == "S" else Denom.hearts
    return max(tabel.to_list()[int(denom)][int(Player.north)], tabel.to_list()[int(denom)][int(Player.south)])


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--antal", type=int, default=PR_GRAENSE, help="par pr. grænse (standard 300)")
    ap.add_argument("--ud", type=Path, default=UD)
    a = ap.parse_args()
    fejl_antal = round(a.antal * FEJL_ANDEL / PR_GRAENSE)

    raekker = list(csv.DictReader(open(CSV, encoding="utf-8")))
    kandidater = {25: [], 31: []}
    for i, r in enumerate(raekker):
        nord, syd = fra_pbn(r["nord"]), fra_pbn(r["syd"])
        t = TRUMF[r["trumffarve"]]
        p = normale_point(nord, syd, t)
        for g in kandidater:
            if abs(p - g) <= VINDUE:
                kandidater[g].append(i)
    print("kandidater:", {g: len(v) for g, v in kandidater.items()})

    pulje = []
    rapport = []
    for g, indeks in kandidater.items():
        rng = random.Random(f"udvalg:{g}")
        rng.shuffle(indeks)
        loest = []  # (i, post, enig)
        faerdig_enig = faerdig_fejl = 0
        for i in indeks:
            if faerdig_enig >= a.antal - fejl_antal and faerdig_fejl >= fejl_antal:
                break
            r = raekker[i]
            nord, syd = fra_pbn(r["nord"]), fra_pbn(r["syd"])
            t = TRUMF[r["trumffarve"]]
            id_ = f"fit:{i}"
            oest, vest = oest_vest(id_, nord, syd)
            stik = dobbeltdummy(nord, oest, syd, vest, r["trumffarve"])
            modell = modellens_kontrakt(normale_point(nord, syd, t), noeglekort_mangler(nord, syd, t))
            enig = modell == kontrakt_af_stik(stik)
            if enig and faerdig_enig >= a.antal - fejl_antal:
                continue
            if not enig and faerdig_fejl >= fejl_antal:
                continue
            faerdig_enig += enig
            faerdig_fejl += not enig
            loest.append({"id": id_, "gruppe": g, "trumf": r["trumffarve"], "nord": pbn_haand(nord), "syd": pbn_haand(syd),
                          "oest": pbn_haand(oest), "vest": pbn_haand(vest), "stik": stik})
        # for få af det ene slags: fyld op med det andet
        mangler = a.antal - len(loest)
        if mangler > 0:
            brugt = {p["id"] for p in loest}
            for i in indeks:
                if mangler == 0:
                    break
                if f"fit:{i}" in brugt:
                    continue
                r = raekker[i]
                nord, syd = fra_pbn(r["nord"]), fra_pbn(r["syd"])
                oest, vest = oest_vest(f"fit:{i}", nord, syd)
                loest.append({"id": f"fit:{i}", "gruppe": g, "trumf": r["trumffarve"], "nord": pbn_haand(nord),
                              "syd": pbn_haand(syd), "oest": pbn_haand(oest), "vest": pbn_haand(vest),
                              "stik": dobbeltdummy(nord, oest, syd, vest, r["trumffarve"])})
                mangler -= 1
        rapport.append((g, len(loest), faerdig_enig, faerdig_fejl))
        pulje.extend(loest)

    pulje.sort(key=lambda p: (p["gruppe"], int(p["id"].split(":")[1])))
    from importlib.metadata import version

    ud = {
        "kilde": "tools/haandevaluering/byg_dd_pulje.py på bridge-model/data/fit_deals.csv (Nord og Syd); Øst og Vest fra seed; stik med DDS",
        "dds": f"endplay {version('endplay')}",
        "graenser": [25, 31],
        "vindue": VINDUE,
        "fordelinger": pulje,
    }
    a.ud.parent.mkdir(parents=True, exist_ok=True)
    a.ud.write_text(json.dumps(ud, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for g, n, enige, fejl in rapport:
        print(f"grænse {g}: {n} par, heraf enige {enige} og uenige {fejl} (før opfyldning)")
    print("skrevet:", a.ud, len(pulje), "par")


if __name__ == "__main__":
    main()
