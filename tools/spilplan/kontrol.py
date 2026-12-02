"""Kontrollen af dobbeltdummy-tallene (SPEC-spilplan.md, trin 1, Kontrollen). Køres efter generatoren.

    python tools/spilplan/kontrol.py                        stikprøven i begge kontrakttyper; fortsætter, hvor den slap
    python tools/spilplan/kontrol.py --raa C:\\temp\\spilplan-proeve\\raa    rådata fra en prøvekørsel

Stikprøven er hver tyvende opgave (5 %: opgave 1, 21, 41, …) og bogens spil. For hver opgave i stikprøven regnes Syds stik
igen med DDS-tabellen (calc_dd_table i tools/udspil/dds.py), som er en anden indgang i DDS end generatorens solve_board,
både i den faktiske fordeling og i alle fordelingerne af Øst–Vests kort, der genskabes fra deres seeds. Fordelingernes
seeds tjekkes også mod rækken fra opgavens seed.

Resultatet står i <raa>/kontrol.json, som accepttest 3 (src/spilplan/data/kontrol.test.ts) sammenligner med appens data.
Kørslen slutter med kode 1, hvis et tal afviger.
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

import generer as g  # noqa: E402
from dds import syds_stik as syds_stik_tabel  # noqa: E402
from dobbeltdummy import BENAEVNELSE  # noqa: E402

#: Hver tyvende opgave er med i stikprøven (5 %).
HVER = 20


def stikproeve(raa: dict) -> list:
    """(nøgle, opgave) for hver tyvende opgave og bogens spil; nøglen er "nr. i" (1, 21, …) eller "bog n"."""
    ud = [(f"opgave {i + 1}", o) for i, o in enumerate(raa["opgaver"]) if i % HVER == 0]
    return ud + [(f"bog {o['bog']}", o) for o in raa["faste"]]


def regn_igen(o: dict) -> dict:
    """Syds stik fra DDS-tabellen i den faktiske fordeling og i fordelingerne fra deres seeds."""
    h = g.fra_pbn_linje(o["pbn"])
    if o["fordelingsseeds"] != g.fordelingsseeds(o["seed"], len(o["fordelingsseeds"])):
        raise RuntimeError(f"Fordelingernes seeds passer ikke med opgavens seed {o['seed']}")
    b = BENAEVNELSE[o["kontrakt"]]
    return {
        "faktisk": syds_stik_tabel(h, b),
        "fordelinger": [syds_stik_tabel(g.oest_vest(h["N"], h["S"], s), b) for s in o["fordelingsseeds"]],
    }


def main() -> None:
    p = argparse.ArgumentParser(description="Kontrollen af dobbeltdummy-tallene til Spilplan")
    p.add_argument("--raa", type=Path, default=g.RAA, help="mappen med rådata (standard: tools/spilplan/raa)")
    a = p.parse_args()

    ud_sti = a.raa / "kontrol.json"
    resultat = {"dato": "", "endplay": version("endplay"), "hver": HVER, "kontrakter": {}}
    if ud_sti.exists():
        with open(ud_sti, encoding="utf-8") as f:
            resultat = json.load(f)
    afvigelser = 0
    start = time.time()
    for k in g.laes_opsaetning()["kontrakter"]:
        sti = a.raa / f"{k['id']}.json"
        if not sti.exists():
            sys.exit(f"{sti} findes ikke; kør generatoren først.")
        with open(sti, encoding="utf-8") as f:
            raa = json.load(f)
        gammel = {x["noegle"]: x for x in resultat["kontrakter"].get(k["id"], {}).get("stikproeve", [])}
        proeve = stikproeve(raa)
        tjekket = []
        for i, (noegle, o) in enumerate(proeve):
            x = gammel.get(noegle)
            if x is None or x["seed"] != o["seed"] or x["pbn"] != o["pbn"]:
                x = {"noegle": noegle, "seed": o["seed"], "pbn": o["pbn"], "kontrakt": o["kontrakt"], **regn_igen(o)}
            x["ens"] = x["faktisk"] == o["dd"]["faktisk"] and x["fordelinger"] == o["dd"]["fordelinger"]
            if not x["ens"]:
                afvigelser += 1
                print(f"  {k['id']} {noegle}: DDS-tabellen giver {x['faktisk']} / {x['fordelinger']}, "
                      f"datasættet {o['dd']['faktisk']} / {o['dd']['fordelinger']}", flush=True)
            tjekket.append(x)
            resultat["kontrakter"][k["id"]] = {"opgaver": len(raa["opgaver"]), "faste": len(raa["faste"]), "stikproeve": tjekket}
            resultat["dato"] = datetime.date.today().isoformat()
            g.skriv(ud_sti, resultat)
            print(f"{k['id']}: {i + 1}/{len(proeve)} tjekket ({noegle}), {(time.time() - start) / 60:.1f} min", flush=True)
        resultat["kontrakter"][k["id"]]["afvigelser"] = sum(1 for x in tjekket if not x["ens"])
        g.skriv(ud_sti, resultat)
    print(f"Kontrollen er færdig: {afvigelser} afvigelser", flush=True)
    sys.exit(1 if afvigelser else 0)


if __name__ == "__main__":
    main()
