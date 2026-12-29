"""Kontrol af src/spilplan/content/trumf.json (docs/specs/SPEC-traek-trumf.md) med endplays DDS.

    python tools/spilplan/trumf_kontrol.py [--skriv] [--antal 60] [id ...]

Ren dobbeltdummy duer ikke som facit, fordi spilføreren dér ser alle kort. Derfor bindes spilførerens udspil efter den
plan, spillet spørger om ("bind" og "fristelse"), modpartens kort prøves i mange tilfældige fordelinger, modparten spiller
dobbeltdummy-bedst, og først når planen er udført, løses resten med åbne kort. Facits plan skal holde kontrakten i mindst
75 % af fordelingerne og i mindst dobbelt så mange afvigelser færre end fristelsen. --skriv gemmer tallene og en fordeling
til "Spil spillet selv" i filen. Med "oest" (taber på taber) står valget efter Vests tredje høje kort, og Øst har præcis så
mange kort i udspilsfarven. Slutter med kode 1, hvis et spil ikke består."""
import json, random, sys
from pathlib import Path
from endplay.types import Deal, Player, Denom, Card
from endplay.dds import solve_board

FIL = Path(__file__).resolve().parents[2] / "src/spilplan/content/trumf.json"
R = "AKQJT98765432"
S = "SHDC"
NEXT = {"N": "E", "E": "S", "S": "W", "W": "N"}
NAVN = {"N": "north", "E": "east", "S": "south", "W": "west"}
TRUMF = "S"
KRAV = 10


def haand(s):
    return dict(zip(S, s.split(".")))


def pbn(h):
    return "N:" + " ".join(".".join("".join(sorted(h[p][s], key=R.index)) for s in S) for p in "NESW")


def cn(c):
    return str(c).translate(str.maketrans("♠♥♦♣", "SHDC"))


def beats(c, b):
    return (c[0] == b[0] and R.index(c[1]) < R.index(b[1])) or (c[0] == TRUMF and b[0] != TRUMF)


def vinder(t):
    best = t[0]
    for p, c in t[1:]:
        if beats(c, best[1]):
            best = (p, c)
    return best[0]


class St:
    def __init__(s, h, leader, trick, ns, hist):
        s.h, s.leader, s.trick, s.ns, s.hist = h, leader, trick, ns, hist

    def turn(s):
        p = s.leader
        for _ in s.trick:
            p = NEXT[p]
        return p

    def legal(s):
        h = s.h[s.turn()]
        if s.trick and h[s.trick[0][1][0]]:
            su = s.trick[0][1][0]
            return [su + r for r in h[su]]
        return [su + r for su in S for r in h[su]]

    def play(s, c):
        p = s.turn()
        h = {k: (dict(v) if k == p else v) for k, v in s.h.items()}
        h[p][c[0]] = h[p][c[0]].replace(c[1], "")
        t = s.trick + [(p, c)]
        if len(t) < 4:
            return St(h, s.leader, t, s.ns, s.hist + [(p, c)])
        w = vinder(t)
        return St(h, w, [], s.ns + (w in "NS"), s.hist + [(p, c)])

    def pbn_fuld(s):
        h = {p: dict(s.h[p]) for p in "NESW"}
        for p, c in s.trick:
            h[p][c[0]] += c[1]
        return pbn(h)


def dds(st):
    d = Deal(st.pbn_fuld())
    d.trump = Denom.find(TRUMF)
    d.first = getattr(Player, NAVN[st.leader])
    for _, c in st.trick:
        d.play(Card(c))
    return {cn(c): n for c, n in solve_board(d)}


def antal_tilbage(st):
    return sum(map(len, st.h[st.turn()].values()))


def aaben(st):
    """Nord-Syds stik i alt med åbne kort."""
    if antal_tilbage(st) == 0:
        return st.ns
    res = dds(st)
    best = max(res.values())
    return st.ns + (best if st.turn() in "NS" else antal_tilbage(st) - best)


def alle(st, p, farve):
    return [farve + r for r in st.h[p][farve]]


def traek(st):
    """Kun trumf spilles ud, til modparten er tom. None: planen er udført."""
    if not (st.h["E"][TRUMF] or st.h["W"][TRUMF]):
        return None
    p = st.turn()
    if p in "NS" and not st.trick and st.h[p][TRUMF]:
        return alle(st, p, TRUMF)
    return []


def afgivet(st, farve, hand, trumfet):
    k = 0
    for i, (q, c) in enumerate(st.hist):
        if q == hand and i % 4 and st.hist[i - i % 4][1][0] == farve and (c[0] == TRUMF if trumfet else c[0] != farve):
            k += 1
    return k


def kryds(b):
    """Krydstrumfning: modfarverne spilles ud, og hver hånd trumfer sin farve "antal" gange. Resten løses åbent."""
    farver = b["farver"]

    def f(st):
        if all(afgivet(st, s, h, True) >= b.get("antal", 2) for h, s in farver.items()):
            return None
        p = st.turn()
        if p in "NS" and not st.trick:
            return [c for s in farver.values() for c in alle(st, p, s)]
        if p in farver and st.trick and st.trick[0][1][0] == farver[p] and not st.h[p][farver[p]]:
            return [c for c in st.legal() if c[0] == TRUMF]
        return []

    return f


def kontrol_plan(kast):
    """Trumfkontrol: første gang Syd er renonce i modpartens farve, kastes en taber (kast) eller trumfes. Så trækkes trumf."""

    def f(st):
        for i in range(0, len(st.hist), 4):
            stik = st.hist[i : i + 4]
            q0, c0 = stik[0]
            if q0 in "EW" and c0[0] != TRUMF and any(q == "S" and c[0] != c0[0] for q, c in stik):
                return traek(st)
        p = st.turn()
        if p == "S" and st.trick and st.trick[0][0] in "EW" and st.trick[0][1][0] != TRUMF and not st.h["S"][st.trick[0][1][0]]:
            return [c for c in st.legal() if (c[0] == TRUMF) != kast]
        if p in "NS" and not st.trick:
            return traek(st) or []
        return [] if (st.h["E"][TRUMF] or st.h["W"][TRUMF]) else None

    return f


def taber(kast):
    """Taber på taber: bordet er renonce i Vests farve i tredje stik og kaster sit laveste kort i farven kast eller trumfer (kast
    er None). Resten løses åbent."""

    def f(st):
        if len(st.hist) > 9:
            return None
        return [c for c in st.legal() if c[0] == TRUMF] if kast is None else alle(st, "N", kast)[-1:]

    return f


def plan(b):
    """Planen som en begrænsning på spilførerens udspil. Efter planen trækkes der trumf."""
    if b["art"] == "traek":
        return traek
    if b["art"] == "kryds":
        return kryds(b)
    if b["art"] == "taber":
        return taber(b["kast"])
    if b["art"] == "kontrol":
        return kontrol_plan(b["kast"])
    farve = b["farve"]

    def f(st):
        if b["art"] == "rejs":
            faerdig = any(c == farve + "A" for _, c in st.hist)
        else:
            faerdig = afgivet(st, farve, b["hand"], b["art"] == "trumf") >= b.get("antal", 1)
        if faerdig:
            return traek(st)
        p = st.turn()
        if p in "NS" and not st.trick:
            return alle(st, p, farve)
        if b["art"] != "rejs" and p == b["hand"] and st.trick and st.trick[0][1][0] == farve and not st.h[p][farve]:
            return [c for c in st.legal() if (c[0] == TRUMF) == (b["art"] == "trumf")]
        return []

    return f


def holder(st, f, memo):
    key = (st.pbn_fuld(), st.leader, tuple(st.trick), st.ns, f(st) is None)
    if key not in memo:
        memo[key] = _holder(st, f, memo)
    return memo[key]


def _holder(st, f, memo):
    if antal_tilbage(st) == 0:
        return st.ns >= KRAV
    # Planen kan aldrig give flere stik end åbne kort; rækker de ikke, er sagen afgjort (kun en genvej).
    if aaben(st) < KRAV:
        return False
    tilladt = f(st)
    if tilladt is None:
        return True
    legal = st.legal()
    ns = st.turn() in "NS"
    valg = (tilladt or legal) if ns else legal
    if len(valg) == 1:
        return holder(st.play(valg[0]), f, memo)
    res = dds(st)

    def vaerdi(c):
        if c in res:
            return res[c]
        return res[min((x for x in res if x[0] == c[0]), key=lambda x: abs(R.index(x[1]) - R.index(c[1])))]

    top = max(vaerdi(c) for c in valg)
    farver = {}
    for c in valg:
        if vaerdi(c) == top:
            farver.setdefault(c[0], []).append(c)
    prov = []
    for g in farver.values():
        hoej, lav = min(g, key=lambda c: R.index(c[1])), max(g, key=lambda c: R.index(c[1]))
        prov += [hoej, lav] if ns and hoej != lav else [lav]
    udfald = (holder(st.play(c), f, memo) for c in prov)
    return any(udfald) if ns else all(udfald)


def fordelinger(spil, antal):
    N, Sd = haand(spil["nord"]), haand(spil["syd"])
    rest = [s + r for s in S for r in R if r not in N[s] and r not in Sd[s]]
    fast = [spil["udspil"], *spil["vest"]]
    rng = random.Random(spil["seed"])
    fundet = 0
    while fundet < antal:
        r = [c for c in rest if c not in fast]
        rng.shuffle(r)
        W = fast + r[: 13 - len(fast)]
        E = r[13 - len(fast):]
        h = {"N": N, "S": Sd}
        for q, cs in (("W", W), ("E", E)):
            h[q] = {s: "".join(sorted((c[1] for c in cs if c[0] == s), key=R.index)) for s in S}
        if "oest" in spil and len(h["E"][spil["udspil"][0]]) != spil["oest"]:
            continue
        fundet += 1
        yield h


def begynd(spil, h):
    """Stillingen, hvor valget står: efter udspillet, eller i taber på taber efter to stik og Vests tredje høje kort."""
    st = St(h, "W", [], 0, []).play(spil["udspil"])
    if "oest" in spil:
        for c in spil["vest"]:
            for p in "NES":
                st = st.play(c[0] + st.h[p][c[0]][-1])
            st = st.play(c)
    return st


def kontrol(spil, antal):
    global TRUMF, KRAV
    TRUMF = spil["kontrakt"][1]
    KRAV = 6 + int(spil["kontrakt"][0])
    rigtig = anden = 0
    eksempel = None
    for h in fordelinger(spil, antal):
        st = begynd(spil, h)
        a = holder(st, plan(spil["bind"]), {})
        b = holder(st, plan(spil["fristelse"]), {})
        rigtig += a
        anden += b
        # "Spil spillet selv" begynder lige efter udspillet, så fordelingen skal også kunne vindes derfra.
        if eksempel is None and a and not b and aaben(St(h, "W", [], 0, []).play(spil["udspil"])) >= KRAV:
            eksempel = pbn(h)
    ok = rigtig >= 0.75 * antal and (antal - anden) >= 2 * (antal - rigtig) and anden <= 0.75 * antal and eksempel
    return ok, {"rigtig": rigtig, "anden": anden, "af": antal}, eksempel


if __name__ == "__main__":
    args = sys.argv[1:]
    skriv = "--skriv" in args
    antal = int(args[args.index("--antal") + 1]) if "--antal" in args else 60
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
            # Filen læses igen, så flere kørsler med hver deres id kan skrive efter hinanden.
            data = json.loads(FIL.read_text(encoding="utf8"))
            next(x for x in data["spil"] if x["id"] == spil["id"]).update(tal=tal, fordeling=eksempel)
            FIL.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    sys.exit(1 if fejl else 0)
