"""Kontrol af src/spilplan/content/bridgementor.json (docs/specs/SPEC-bridgementor.md) med endplays DDS.

    PYTHONPATH=tools/spilplan python tools/spilplan/bridgementor_kontrol.py [--skriv] [--antal 400] [id ...]

Fordelingerne passer til udspillet og til meldingerne ("krav" og "vest"). Planen bindes, modparten spiller dobbeltdummy-bedst,
og resten løses med åbne kort (planerne fra trumf_kontrol, blokade_kontrol og travlt_farve). Facits plan skal holde i mindst
75 % af fordelingerne, og den fristende plan skal holde i højst 75 % og gå ned mindst dobbelt så ofte. --skriv gemmer tallene og
spillets faste fordeling: en almindelig fordeling (ingen renonce, ingen farve på over seks), hvor facit holder og fristelsen ikke."""
import json, random, sys
from pathlib import Path
import trumf_kontrol as t
import blokade_kontrol as b
import travlt_farve as tf

FIL = Path(__file__).resolve().parents[2] / "src/spilplan/content/bridgementor.json"
HP = {"A": 4, "K": 3, "Q": 2, "J": 1}


def planen(p):
    if p["art"] == "koe":
        return b.plan({k: v for k, v in p.items() if k != "art"})
    if p["art"] == "holdup":
        return tf.es_i_runde(p["haand"], p["farve"], p["runde"])
    if p["art"] == "knib":
        return tf.knib(p["farve"], p["trumf"], p["fra"])
    return t.plan(p)


def passer(h, krav):
    for hos, k in krav.items():
        kort = h[hos]
        if "hp" in k and not k["hp"][0] <= sum(HP.get(c, 0) for s in kort.values() for c in s) <= k["hp"][1]:
            return False
        if any(c[1] not in kort[c[0]] for c in k.get("har", [])):
            return False
        if any(len(kort[s]) < n for s, n in k.get("min", {}).items()) or any(len(kort[s]) != n for s, n in k.get("len", {}).items()):
            return False
    return True


def fordelinger(spil, antal, seed=11):
    N, Sd = t.haand(spil["nord"]), t.haand(spil["syd"])
    assert sum(map(len, N.values())) == 13 and sum(map(len, Sd.values())) == 13, spil["id"]
    rest = [s + r for s in t.S for r in t.R if r not in N[s] and r not in Sd[s]]
    assert len(rest) == 26, spil["id"]
    fast = [spil["udspil"], *spil["vest"]]
    fri = [c for c in rest if c not in fast]
    rng = random.Random(seed)
    fundet = forsoeg = 0
    while fundet < antal:
        forsoeg += 1
        assert forsoeg < 5_000_000, spil["id"]
        rng.shuffle(fri)
        W = fast + fri[: 13 - len(fast)]
        E = fri[13 - len(fast):]
        saml = lambda cs: {s: "".join(sorted((c[1] for c in cs if c[0] == s), key=t.R.index)) for s in t.S}
        h = {"N": N, "S": Sd, "W": saml(W), "E": saml(E)}
        if passer(h, spil["krav"]):
            fundet += 1
            yield h


def almindelig(h):
    return all(0 < len(s) <= 6 for p in "EW" for s in h[p].values())


def kontrol(spil, antal):
    t.TRUMF = "-" if spil["kontrakt"].endswith("NT") else spil["kontrakt"][1]
    t.KRAV = 6 + int(spil["kontrakt"][0])
    rigtig = anden = 0
    eksempel = None
    for h in fordelinger(spil, antal):
        st = t.St(h, "W", [], 0, []).play(spil["udspil"])
        a = t.holder(st, planen(spil["facit"]), {})
        f = t.holder(st, planen(spil["fristelse"]), {})
        rigtig += a
        anden += f
        if eksempel is None and a and not f and almindelig(h) and t.aaben(st) >= t.KRAV:
            eksempel = t.pbn(h)
    ok = rigtig >= 0.75 * antal and anden <= 0.75 * antal and antal - anden >= 2 * (antal - rigtig) and eksempel is not None
    return ok, {"rigtig": rigtig, "anden": anden, "af": antal}, eksempel


t.dds = b.dds


if __name__ == "__main__":
    args = sys.argv[1:]
    skriv = "--skriv" in args
    antal = int(args[args.index("--antal") + 1]) if "--antal" in args else 400
    ids = [a for i, a in enumerate(args) if not a.startswith("--") and (i == 0 or args[i - 1] != "--antal")]
    fejl = 0
    for spil in json.loads(FIL.read_text(encoding="utf8"))["spil"]:
        if ids and spil["id"] not in ids:
            continue
        ok, tal, eksempel = kontrol(spil, antal)
        print("ok  " if ok else "FEJL", spil["id"], tal, eksempel, flush=True)
        fejl += not ok
        if skriv and ok:
            data = json.loads(FIL.read_text(encoding="utf8"))
            next(x for x in data["spil"] if x["id"] == spil["id"]).update(tal=tal, fordeling=eksempel)
            FIL.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    sys.exit(1 if fejl else 0)
