"""Generatoren til Spilplan (SPEC-spilplan.md, trin 1, Generatoren).

    python tools/spilplan/generer.py --kontrakt 3NT     én kontrakttype (3NT eller 4M); fortsætter, hvor den slap
    python tools/spilplan/generer.py --alle             begge efter hinanden
    python tools/spilplan/generer.py --alle --antal 2 --ud C:\\temp\\spilplan-proeve
                                                        prøvekørsel: 2 opgaver pr. kontrakt i en anden mappe

Opgaverne: mulberry32(kontrakttypens seed i opsaetning.json) giver en række seeds. For hvert seed giver deal(seed) de fire
hænder (tools/udspil/dealer.py, en port af appens deal), og Nords og Syds hænder skal opfylde kontrakttypens krav
(regnskab.py). En hånd, der kan bruges til opgave 3 (underskud 1 og mindst én kilde), tages altid; en anden tages kun,
mens der er færre end opgaver − opgave3 af dem. Så har datasættet præcis `opgaver` opgaver, og mindst `opgave3` af dem
kan bruges til opgave 3.

Dobbeltdummy (kun til facit, ikke til at vælge opgaverne): Syds stik som spilfører i kontrakten (a) i den faktiske
fordeling og (b) i `fordelinger` fordelinger af Øst–Vests 26 kort. Fordelingernes seeds er de første tal fra
mulberry32(opgavens seed); for hvert blandes de 26 kort, Nord og Syd ikke har, i stigende orden med shuffle, og de første
13 gives til Øst og resten til Vest.

De faste opgaver er bogens spil 1, 2 og 5 (opsaetning.json, "faste"): hænderne står fast, og seedet bruges kun til
fordelingerne. De skal ikke opfylde kravene.

Rådata: tools/spilplan/raa/<type>.json (regnskabet, kilderne og seeds). Appens data: src/spilplan/content/<type>.json
(hænderne som PBN, seeds og dobbeltdummy-tallene; ingen facit). Begge skrives efter hver opgave.
"""
import argparse
import datetime
import json
import sys
import time
from importlib.metadata import version
from pathlib import Path

HER = Path(__file__).resolve().parent
# Spilplans egne moduler først (tools/udspil har også et generer.py og et kontrol.py), tools/udspil bagest.
sys.path.insert(0, str(HER))
sys.path.append(str(HER.parent / "udspil"))

from dds import fra_pbn, pbn_haand  # noqa: E402
from dealer import deal  # noqa: E402
from dobbeltdummy import syds_stik  # noqa: E402
from regnskab import krav_farve, krav_sans, opgave3, regnskab  # noqa: E402
from rng import Mulberry32, shuffle  # noqa: E402

# 2: taberreglen blev rettet (SPEC-spilplan.md). De gemte rådata er fra version 1 og kan ikke fortsættes; en ny kørsel
# fra bunden vælger andre hænder, så bunkens nøgler kræver et nyt skema (spilplan:v2).
GENERATOR_VERSION = 2
ROD = HER.parents[1]
OPSAETNING = HER / "opsaetning.json"
RAA = HER / "raa"
APP = ROD / "src" / "spilplan" / "content"
PLADSER = ("N", "E", "S", "W")
KRAV = {"3NT": krav_sans, "4M": krav_farve}


def laes_opsaetning() -> dict:
    with open(OPSAETNING, encoding="utf-8") as f:
        return json.load(f)


def pbn(h: dict) -> str:
    """De fire hænder som én PBN-linje med Nord først."""
    return "N:" + " ".join(pbn_haand(h[p]) for p in PLADSER)


def fra_pbn_linje(linje: str) -> dict:
    if not linje.startswith("N:"):
        raise ValueError(f"PBN-linjen skal starte med N: {linje}")
    haender = linje[2:].split(" ")
    h = {p: fra_pbn(t) for p, t in zip(PLADSER, haender, strict=True)}
    if len({c for p in PLADSER for c in h[p]}) != 52:
        raise ValueError(f"PBN-linjen har ikke 52 forskellige kort: {linje}")
    return h


def oest_vest(nord: list, syd: list, seed: int) -> dict:
    """En fordeling af Øst–Vests 26 kort: kortene, Nord og Syd ikke har, i stigende orden blandes; 13 til Øst, 13 til Vest."""
    ns = set(nord) | set(syd)
    resten = shuffle([c for c in range(52) if c not in ns], Mulberry32(seed))
    return {"N": sorted(nord), "E": resten[0:13], "S": sorted(syd), "W": resten[13:26]}


def fordelingsseeds(seed: int, antal: int) -> list:
    rng = Mulberry32(seed)
    return [rng.uint32() for _ in range(antal)]


def kontraktnavn(type_: str, r: dict) -> str:
    """Kontrakten: 3NT, eller 4H/4S efter trumfen."""
    return "3NT" if type_ == "3NT" else "4" + r["trumf"]


def dobbeltdummy(h: dict, kontrakt: str, seed: int, antal: int) -> dict:
    """Syds stik i den faktiske fordeling og i `antal` fordelinger af Øst–Vests kort fra seedet."""
    seeds = fordelingsseeds(seed, antal)
    stik = syds_stik([h] + [oest_vest(h["N"], h["S"], s) for s in seeds], kontrakt)
    return {"fordelingsseeds": seeds, "dd": {"faktisk": stik[0], "fordelinger": stik[1:]}}


def skriv(sti: Path, data: dict) -> None:
    sti.parent.mkdir(parents=True, exist_ok=True)
    tmp = sti.with_suffix(".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    # Windows: et andet program (fx VS Code eller antivirus) kan holde filen et øjeblik.
    for forsoeg in range(20):
        try:
            tmp.replace(sti)
            return
        except PermissionError:
            if forsoeg == 19:
                raise
            time.sleep(0.5)


def hoved(type_: str, seed: int, antal_fordelinger: int) -> dict:
    return {
        "kontrakt": type_,
        "generator": GENERATOR_VERSION,
        "endplay": version("endplay"),
        "dato": datetime.date.today().isoformat(),
        "seed": seed,
        "fordelinger": antal_fordelinger,
    }


def app_data(raa: dict) -> dict:
    """Appens data: hænderne, seeds og dobbeltdummy-tallene, uden regnskab og kilder."""
    felter = ("seed", "kontrakt", "pbn", "dd")
    return {
        **{k: raa[k] for k in ("kontrakt", "generator", "endplay", "dato", "seed", "fordelinger")},
        "opgaver": [{k: o[k] for k in felter} for o in raa["opgaver"]],
        "faste": [{"bog": o["bog"], **{k: o[k] for k in felter}} for o in raa["faste"]],
    }


def genregn(type_: str, raa_sti: Path) -> None:
    """Regner regnskabet, kilderne og `opgave3` igen for de gemte hænder, når reglen er rettet. Hænderne, seeds og
    dobbeltdummy-tallene er uændrede, så opgavernes pladser (bunkens nøgler) og appens datafil er de samme."""
    with open(raa_sti, encoding="utf-8") as f:
        raa = json.load(f)
    for o in raa["faste"] + raa["opgaver"]:
        h = fra_pbn_linje(o["pbn"])
        o["regnskab"] = regnskab(type_, h["N"], h["S"])
        o["opgave3"] = opgave3(o["regnskab"])
    skriv(raa_sti, raa)
    print(f"{type_}: {len(raa['opgaver'])} opgaver genregnet; til opgave 3: {sum(o['opgave3'] for o in raa['opgaver'])}")


def kandidater(type_: str, seed: int, start: int = 0):
    """(nr, seed, hænder, regnskab) for hvert seed i rækken, der opfylder kravene; nr er seedets plads (1, 2, …).

    `start` springer de første seeds over (en kørsel, der fortsætter, starter efter den sidste gemte opgave).
    """
    rng = Mulberry32(seed)
    for _ in range(start):
        rng.uint32()
    nr = start
    krav = KRAV[type_]
    while True:
        s = rng.uint32()
        nr += 1
        h = deal(s)
        r = krav(h["N"], h["S"])
        if r is not None:
            yield nr, s, h, r


def koer(type_: str, fil: dict, antal: int, raa_sti: Path, app_sti: Path) -> None:
    kontrakt = next(k for k in fil["kontrakter"] if k["id"] == type_)
    n_ford = fil["fordelinger"]
    kvote = (antal * fil["opgave3"] + fil["opgaver"] // 2) // fil["opgaver"]
    raa = None
    if raa_sti.exists():
        with open(raa_sti, encoding="utf-8") as f:
            raa = json.load(f)
        if (raa["generator"], raa["fordelinger"], raa["seed"]) != (GENERATOR_VERSION, n_ford, kontrakt["seed"]):
            sys.exit(f"{raa_sti} er lavet med en anden generator, et andet antal fordelinger eller et andet seed; "
                     "slet filen for at starte forfra.")
    if raa is None:
        raa = {**hoved(type_, kontrakt["seed"], n_ford), "opgaver": [], "faste": []}

    def gem() -> None:
        raa["dato"] = datetime.date.today().isoformat()
        skriv(raa_sti, raa)
        skriv(app_sti, app_data(raa))

    # Bogens spil først (tre opgaver i alt).
    faste = [f for f in fil["faste"] if f["type"] == type_]
    for j, fast in enumerate(faste):
        gammel = raa["faste"][j] if j < len(raa["faste"]) else None
        if gammel and (gammel["bog"], gammel["pbn"], gammel["seed"]) == (fast["bog"], fast["pbn"], fast["seed"]):
            continue
        h = fra_pbn_linje(fast["pbn"])
        r = regnskab(type_, h["N"], h["S"])
        if kontraktnavn(type_, r) != fast["kontrakt"]:
            sys.exit(f"Bogens spil {fast['bog']}: kontrakten {fast['kontrakt']} passer ikke med trumfen {r['trumf']}.")
        o = {"bog": fast["bog"], "seed": fast["seed"], "kontrakt": fast["kontrakt"], "pbn": pbn(h),
             "regnskab": r, "opgave3": opgave3(r), **dobbeltdummy(h, fast["kontrakt"], fast["seed"], n_ford)}
        raa["faste"][j:j + 1] = [o]
        gem()
        print(f"{type_}: bogens spil {fast['bog']} regnet (Syd får {o['dd']['faktisk']} stik)", flush=True)
    del raa["faste"][len(faste):]

    opgaver = raa["opgaver"]
    if len(opgaver) > antal:
        sys.exit(f"{raa_sti} har {len(opgaver)} opgaver, flere end {antal}; slet filen for at starte forfra.")
    tre = sum(1 for o in opgaver if o["opgave3"])
    start = time.time()
    regnet = tre_regnet = 0
    kilde = kandidater(type_, kontrakt["seed"], opgaver[-1]["nr"] if opgaver else 0)
    while len(opgaver) < antal:
        nr, s, h, r = next(kilde)
        e = opgave3(r)
        if not e and len(opgaver) - tre >= antal - kvote:
            continue
        k = kontraktnavn(type_, r)
        opgaver.append({"nr": nr, "seed": s, "kontrakt": k, "pbn": pbn(h), "regnskab": r, "opgave3": e,
                        **dobbeltdummy(h, k, s, n_ford)})
        tre += e
        tre_regnet += e
        regnet += 1
        gem()
        brugt = time.time() - start
        pr_opgave = brugt / regnet
        # Hænderne til opgave 3 er sjældnere end de andre, så resten tager mindst den tid, de manglende af dem tager.
        tilbage = (antal - len(opgaver)) * pr_opgave
        if tre_regnet:
            tilbage = max(tilbage, (kvote - tre) * brugt / tre_regnet)
        print(f"{type_}: opgave {len(opgaver)}/{antal} (til opgave 3: {tre}/{kvote}), seed nr. {nr}, "
              f"{pr_opgave:.1f} s pr. opgave, ca. {tilbage / 60:.0f} min tilbage", flush=True)
    gem()

    if type_ == "4M":
        nord = sum(1 for o in opgaver if o["regnskab"]["trumfhaand"] == "N")
        print(f"{type_}: Nord er trumfhånd i {nord} af {len(opgaver)} opgaver (mindst en fjerdedel kræves).", flush=True)
        if 4 * nord < len(opgaver) and antal == fil["opgaver"]:
            print("ADVARSEL: færre end en fjerdedel af opgaverne har Nord som trumfhånd.", flush=True)
    print(f"{type_}: færdig ({len(opgaver)} opgaver, {tre} til opgave 3) på {(time.time() - start) / 60:.1f} min", flush=True)


def main() -> None:
    p = argparse.ArgumentParser(description="Generatoren til Spilplan (SPEC-spilplan.md, trin 1)")
    g = p.add_mutually_exclusive_group(required=True)
    g.add_argument("--kontrakt", choices=sorted(KRAV), help="kontrakttypen: 3NT eller 4M (4♥ og 4♠)")
    g.add_argument("--alle", action="store_true", help="begge kontrakttyper efter hinanden")
    p.add_argument("--antal", type=int, help="antal opgaver pr. kontrakttype (standard: tallet i opsaetning.json)")
    p.add_argument("--ud", type=Path, help="anden mappe til rådata og appens data (prøvekørsel)")
    p.add_argument("--genregn", action="store_true", help="kun regnskabet igen for de gemte hænder (ingen nye hænder)")
    a = p.parse_args()

    fil = laes_opsaetning()
    antal = a.antal or fil["opgaver"]
    typer = [k["id"] for k in fil["kontrakter"]] if a.alle else [a.kontrakt]
    raa_mappe = a.ud / "raa" if a.ud else RAA
    app_mappe = a.ud / "app" if a.ud else APP
    for t in typer:
        if a.genregn:
            genregn(t, raa_mappe / f"{t}.json")
            continue
        koer(t, fil, antal, raa_mappe / f"{t}.json", app_mappe / f"{t}.json")


if __name__ == "__main__":
    main()
