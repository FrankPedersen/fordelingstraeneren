"""Bygger src/spilplan/content/travlt-farve.json: hold-up og den farlige hånd i farvekontrakt til "Hvem har travlt?"
(docs/specs/SPEC-hold-1-og-dyk.md) med endplays DDS.

    PYTHONPATH=tools/spilplan python tools/spilplan/travlt_farve.py [--skriv] [--antal 1000] [id ...]

Planen bindes, modparten spiller dobbeltdummy-bedst i mange tilfældige fordelinger, og resten løses med åbne kort (som
trumf_kontrol.py). Fordelingerne passer til udspillet og til det, opgaven oplyser: Vests længde i udspilsfarven ved
hold-up, og hvem der har esset, ved den farlige hånd. Den rigtige plan skal holde i mindst 75 % og være mindst 15
procentpoint bedre end de andre. Filen rettes aldrig i hånden."""
import json, random, sys
from pathlib import Path
import trumf_kontrol as t

FIL = Path(__file__).resolve().parents[2] / "src/spilplan/content/travlt-farve.json"
SYMBOL = dict(zip(t.S, "♠♥♦♣"))
ANTAL = 1000
VEST_ELLER_OEST = [{"da": "Vest", "en": "West"}, {"da": "Øst", "en": "East"}, {"da": "Det er lige meget", "en": "It does not matter"}]
GANGE = [{"da": "Første gang", "en": "The first time"}, {"da": "Anden gang", "en": "The second time"}, {"da": "Tredje gang", "en": "The third time"}]
NR = [("første", "first"), ("anden", "second"), ("tredje", "third")]

# id: kontrakt, Nord, Syd, udspil, facit (hold-up: 0-2 = hvilken gang esset tages) eller essets kort og hånd (farlig).
HOLDUP = {
    "h7": ("4S", "AKT4.KQ74.AT.A87", "QJ6532.9.Q53.632", "CK", 1),
    "h8": ("4H", "863.QJ84.A8.J543", "A95.AK752.QJ2.AT", "SK", 1),
    "h9": ("4H", "A53.AQ94.AJT7.K5", "876.KJ732.6.JT93", "SK", 1),
    "h10": ("4H", "QJ8.AT9.743.AKQ7", "974.KQJ873.A62.5", "DK", 0),
    "h11": ("4S", "984.AKJT8.632.KT", "AQJ765.Q.A97.943", "DK", 0),
}
# Farlig hånd: sidst står farven med tovejsknibningen (E B hos Nord, K 10 hos Syd).
FARLIG = {
    "f7": ("4S", "KQ54.A3.AJ84.962", "AJT93.K2.KT3.K75", "HQ", "W", "CA", "D"),
    "f8": ("4H", "A3.KQ54.942.AJ75", "K2.AJT93.K83.KT4", "SQ", "W", "DA", "C"),
    "f9": ("4H", "A3.KQT95.K74.AJ3", "K2.AJ84.962.KT85", "SQ", "E", "DA", "C"),
    "f10": ("4S", "QT54.K75.A3.AJ64", "AKJ93.962.K2.KT5", "DQ", "E", "HA", "C"),
}


def farve(h, f):
    return t.haand(h)[f]


def fordelinger(nord, syd, udspil, antal, seed, laengde=None, hos=None, kort=None):
    """Tilfældige fordelinger. Udspillet er toppen af en sekvens: det næste kort er hos Vest, og de højere er ikke."""
    N, Sd = t.haand(nord), t.haand(syd)
    f, r = udspil
    naeste = f + t.R[t.R.index(r) + 1]
    rest = [s + c for s in t.S for c in t.R if c not in N[s] and c not in Sd[s]]
    fast = [udspil, naeste] + ([kort] if hos == "W" else [])
    fri = [c for c in rest if c not in fast]
    hoejere = {f + c for c in t.R[: t.R.index(r)]} if r == "Q" else set()
    rng = random.Random(seed)
    fundet = 0
    while fundet < antal:
        rng.shuffle(fri)
        W = fast + fri[: 13 - len(fast)]
        if laengde and sum(c[0] == f for c in W) != laengde or hoejere & set(W) or (hos == "E" and kort in W):
            continue
        E = fri[13 - len(fast):]
        saml = lambda cs: {s: "".join(sorted((c[1] for c in cs if c[0] == s), key=t.R.index)) for s in t.S}
        fundet += 1
        yield {"N": N, "S": Sd, "W": saml(W), "E": saml(E)}


def es_i_runde(hos, f, n):
    """Esset i f tages, når farven spilles for n'te gang; indtil da lægges det laveste kort."""
    def plan(st):
        if "A" not in st.h[hos][f]:
            return None
        p = st.turn()
        if p not in "NS":
            return []
        if not st.trick or st.trick[0][1][0] != f or not st.h[p][f]:
            return None
        lave = [f + c for c in st.h[p][f] if c != "A"]
        runde = 1 + sum(st.hist[i][1][0] == f for i in range(0, len(st.hist) - len(st.trick), 4))
        if p == hos and (runde >= n or not lave):
            return [f + "A"]
        return [lave[-1]]
    return plan


def knib(c, trumf, fra):
    """Trumfen trækkes, og derefter knibes der i c: fra Syd spilles 10'eren mod E B (kun Øst kan vinde med damen), fra Nord
    bonden mod K 10 (kun Vest). Toppen i samme hånd må tages først. Når der er knebet, eller damen er faldet, spilles der frit."""
    kort, anden = {"S": ("T", "N"), "N": ("J", "S")}[fra]

    def andet(st, p):
        return [q + x for q in t.S if q != c for x in st.h[p][q]]

    def plan(st):
        n = len(st.hist) - len(st.trick)
        p = st.turn()
        foer = st.hist[:n]
        if any(x[1] == c + "Q" for x in foer) or any(foer[i] == (fra, c + kort) for i in range(4, n, 4)):
            return None
        if p not in "NS":
            return []
        if st.trick:
            hvem, k = st.trick[0]
            f = k[0]
            if f != c or n == 0:
                return [f + x for x in st.h[p][f]] or andet(st, p)
            if not st.h[p][c]:
                return None
            hoeje = [c + x for x in st.h[p][c] if x in "AK"]
            return hoeje[:1] or None if hvem == anden else [c + st.h[p][c][-1]]
        if any(st.h[q][trumf] for q in "EW") and st.h[p][trumf]:
            return [trumf + x for x in st.h[p][trumf]]
        cc = st.h[p][c]
        if not cc:
            return []
        if p == anden:
            return [c + cc[-1]]
        return [c + x for x in cc if x == kort] + [c + x for x in cc[:1] if x in "AK"]

    return plan


def proev(kontrakt, udspil, verden, planer):
    t.TRUMF, t.KRAV = kontrakt[1], 6 + int(kontrakt[0])
    tal = [0] * len(planer)
    for h in verden:
        st = t.St(h, "W", [], 0, []).play(udspil)
        ud = [t.holder(st, p, {}) for p in planer]
        tal = [a + b for a, b in zip(tal, ud)]
        yield h, ud, tal


def byg(i, antal):
    seed = 7
    if i in HOLDUP:
        k, n, s, u, facit = HOLDUP[i]
        f = u[0]
        hos = "N" if "A" in farve(n, f) else "S"
        planer = [es_i_runde(hos, f, r) for r in (1, 2, 3)]
        verden = fordelinger(n, s, u, antal, seed, laengde=5)
        navne = [{"da": f"{SYMBOL[f]}E tages {a} gang", "en": f"Take the {SYMBOL[f]}A the {b} time"} for a, b in NR]
        spm = {"da": f"Vest har fem {SYMBOL[f]}. Hvornår tager du {SYMBOL[f]}E?", "en": f"West has five {SYMBOL[f]}. When do you take the {SYMBOL[f]}A?"}
        svar, plan, typ, neg = GANGE, facit, "holdup", facit == 0
    else:
        k, n, s, u, hos, kort, c = FARLIG[i]
        f = u[0]
        # Planen med bonden fra Nord giver kun Vest stik på damen; planen med 10'eren fra Syd giver kun Øst.
        planer = [knib(c, k[1], "N"), knib(c, k[1], "S")]
        verden = fordelinger(n, s, u, antal, seed, hos=hos, kort=kort)
        x = SYMBOL[c]
        navne = [
            {"da": f"Trumfen trækkes, derefter {x}B fra bordet (kun Vest kan få stik på damen)", "en": f"Draw trumps, then the {x}J from dummy (only West can win the queen)"},
            {"da": f"Trumfen trækkes, derefter {x}10 fra hånden (kun Øst kan få stik på damen)", "en": f"Draw trumps, then the {x}10 from hand (only East can win the queen)"},
        ]
        e, hv = f"{SYMBOL[kort[0]]}", {"W": ("Vest", "West"), "E": ("Øst", "East")}[hos]
        spm = {"da": f"{hv[0]} har {e}E. Hvilken modspiller må ikke komme ind?", "en": f"{hv[1]} has the {e}A. Which defender must not get the lead?"}
        facit = 1 if hos == "W" else 0
        svar, plan, typ, neg = VEST_ELLER_OEST, 1 - facit, "farlig", False
    eksempel = None
    for h, ud, tal in proev(k, u, verden, planer):
        if eksempel is None and ud[plan] and sum(ud) == 1:
            eksempel = h
    t.TRUMF = k[1]
    st = t.St(eksempel, "W", [], 0, []).play(u)
    vist = [vis(st, p) for p in planer]
    ok = tal[plan] >= 0.75 * antal and all(tal[plan] - x >= 0.15 * antal for j, x in enumerate(tal) if j != plan)
    andre = [q for q in t.S if q != f and q != k[1]]
    b = FARLIG[i][6] if i in FARLIG else andre[0]
    return ok, tal, {
        "id": i, "type": typ, "negativ": neg, "kontrakt": k, "pbn": t.pbn(eksempel), "udspil": u, "sekvens": True,
        "stik": [[u, None, None, None]], "facit": facit, "plan": plan, "spm": spm, "svar": svar,
        "planer": [{"navn": a, "holdt": x, "vist": v} for a, x, v in zip(navne, tal, vist)], "antal": antal,
        "farver": {"L": f, "A": next(q for q in andre if q != b), "B": b, "C": k[1]},
    }


def vis(st, plan):
    """Nord-Syds stik på de viste hænder: planen følges mod bedste modspil."""
    bedst = 0
    for krav in range(13, 0, -1):
        t.KRAV = krav
        if t.holder(st, plan, {}):
            bedst = krav
            break
    return bedst


if __name__ == "__main__":
    args = sys.argv[1:]
    antal = int(args[args.index("--antal") + 1]) if "--antal" in args else ANTAL
    ids = [a for j, a in enumerate(args) if not a.startswith("--") and (j == 0 or args[j - 1] != "--antal")]
    fejl = 0
    for i in ids or [*HOLDUP, *FARLIG]:
        ok, tal, spil = byg(i, antal)
        print("ok  " if ok else "FEJL", i, tal, [p["vist"] for p in spil["planer"]], flush=True)
        fejl += not ok
        if "--skriv" in args and ok:
            # Filen læses igen, så flere kørsler med hver deres id kan skrive efter hinanden.
            gamle = json.loads(FIL.read_text(encoding="utf8"))["spil"] if FIL.exists() else []
            nye = [x for x in gamle if x["id"] != i] + [spil]
            nye.sort(key=lambda x: (x["id"][0], int(x["id"][1:])))
            FIL.write_text(json.dumps({"kilde": "tools/spilplan/travlt_farve.py", "spil": nye}, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    sys.exit(1 if fejl else 0)
