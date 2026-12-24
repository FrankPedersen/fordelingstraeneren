"""Kontrol af src/spilplan/content/blokade.json (docs/specs/SPEC-udspil-slem-og-blokader.md) med endplays DDS.

    python tools/spilplan/blokade_kontrol.py [--skriv] [--antal 40] [id ...]

Hver svarmulighed er en plan: de kort, Nord og Syd lægger, i rækkefølge pr. hånd. Planen bindes, modparten spiller
dobbeltdummy-bedst i mange tilfældige fordelinger, og når begge hænders kort i planen er brugt, løses resten med åbne
kort (som trumf_kontrol.py). Facits plan skal holde kontrakten i mindst 75 % af fordelingerne; hver af de andre skal
holde i højst 75 % og gå ned mindst dobbelt så ofte. --skriv gemmer tallene og en fordeling til "Spil spillet selv"."""
import json, sys
from pathlib import Path
from endplay.types import Deal, Player, Denom, Card
from endplay.dds import solve_board
import trumf_kontrol as t

FIL = Path(__file__).resolve().parents[2] / "src/spilplan/content/blokade.json"


def dds(st):
    d = Deal(st.pbn_fuld())
    d.trump = Denom.nt
    d.first = getattr(Player, t.NAVN[st.leader])
    for _, c in st.trick:
        d.play(Card(c))
    return {t.cn(c): n for c, n in solve_board(d)}


def plan(p):
    """Næste kort i håndens kø lægges, når det er lovligt; ellers vælges frit. Tomme køer: resten med åbne kort."""
    def f(st):
        tilbage = {h: [c for c in p.get(h, []) if c[1] in st.h[h][c[0]]] for h in "NS"}
        if not (tilbage["N"] or tilbage["S"]):
            return None
        h = st.turn()
        if h in "NS" and tilbage[h] and tilbage[h][0] in st.legal():
            return [tilbage[h][0]]
        return []
    return f


t.dds = dds
t.TRUMF = "-"


def kontrol(spil, antal):
    t.KRAV = 6 + int(spil["kontrakt"][0])
    tal = [0] * len(spil["valg"])
    eksempel = None
    for h in t.fordelinger(spil, antal):
        st = t.St(h, "W", [], 0, []).play(spil["udspil"])
        ud = [t.holder(st, plan(v), {}) for v in spil["valg"]]
        tal = [a + b for a, b in zip(tal, ud)]
        if eksempel is None and ud[spil["svar"]] and sum(ud) == 1:
            eksempel = t.pbn(h)
    r = tal[spil["svar"]]
    ok = r >= 0.75 * antal and eksempel is not None and all(
        n <= 0.75 * antal and antal - n >= 2 * (antal - r) for i, n in enumerate(tal) if i != spil["svar"])
    return ok, {"valg": tal, "af": antal}, eksempel


if __name__ == "__main__":
    args = sys.argv[1:]
    skriv = "--skriv" in args
    antal = int(args[args.index("--antal") + 1]) if "--antal" in args else 40
    ids = [a for i, a in enumerate(args) if not a.startswith("--") and (i == 0 or args[i - 1] != "--antal")]
    data = json.loads(FIL.read_text(encoding="utf8"))
    fejl = 0
    for spil in data["spil"]:
        if ids and spil["id"] not in ids:
            continue
        ok, tal, eksempel = kontrol(spil, antal)
        print("ok  " if ok else "FEJL", spil["id"], tal, flush=True)
        fejl += not ok
        if skriv and ok:
            spil.update(tal=tal, fordeling=eksempel)
            FIL.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    sys.exit(1 if fejl else 0)
