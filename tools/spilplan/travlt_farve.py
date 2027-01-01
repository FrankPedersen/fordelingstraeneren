"""Bygger src/spilplan/content/travlt-farve.json: spillene i farvekontrakt til "Hvem har travlt?" med endplays DDS.
Hold-up og den farlige hånd (docs/specs/SPEC-hold-1-og-dyk.md), tempo og rækkefølge af chancer (SPEC-chancer-og-tempo-i-farve.md).

    PYTHONPATH=tools/spilplan python tools/spilplan/travlt_farve.py [--skriv] [--antal 1000] [id ...]

Planen bindes, modparten spiller dobbeltdummy-bedst i mange tilfældige fordelinger, og resten løses med åbne kort (som
trumf_kontrol.py). Fordelingerne passer til udspillet og til det, opgaven oplyser: Vests længde i udspilsfarven ved
hold-up, og hvem der har esset, ved den farlige hånd. Den rigtige plan skal holde i mindst 75 % og være mindst 15
procentpoint bedre end de andre. Ved rækkefølge af chancer er kravet kun 8 procentpoint, og ved tempo gælder de 75 % ikke
et modeksempel, hvor en knibning er den eneste chance. Begge dele er som i 3NT (travlt.py). Filen rettes aldrig i hånden."""
import json, random, sys
from pathlib import Path
import trumf_kontrol as t

FIL = Path(__file__).resolve().parents[2] / "src/spilplan/content/travlt-farve.json"
SYMBOL = dict(zip(t.S, "♠♥♦♣"))
ANTAL = 1000
VEST_ELLER_OEST = [{"da": "Vest", "en": "West"}, {"da": "Øst", "en": "East"}, {"da": "Det er lige meget", "en": "It does not matter"}]
GANGE = [{"da": "Første gang", "en": "The first time"}, {"da": "Anden gang", "en": "The second time"}, {"da": "Tredje gang", "en": "The third time"}]
HVOR_MANGE = [{"da": "Ingen gange", "en": "Not at all"}, {"da": "Én gang", "en": "Once"}, {"da": "To gange", "en": "Twice"}]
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
# Tempo: farven, der etableres, og hånden med den; så knibningsfarven og hånden med E D. Sidst facit (0-2 gange) og planen.
TEMPO = {
    "t7": ("4H", "KQJ4.K53.874.863", "62.AQJT97.A53.AQ", "DK", "S", "N", "C", "S", 1, 0),
    "t8": ("4S", "532.JT9.874.AQ42", "KQJT987.KQ.A53.7", "DK", "H", "S", "C", "N", 0, 1),
    "t9": ("4S", "K53.QJT9.863.K74", "AQJT97.62.AQ.A53", "CQ", "H", "N", "D", "S", 2, 0),
}
# Rækkefølge af chancer: Vest har taget tre stik og skifter til trumf. Så farven med E K hos Nord og farven med E D hos Syd.
CHANCER = {
    "r7": ("4S", "J53.742.86.AKJ64", "AKQ986.853.AQ.72", "HA HK HQ S2", "C", "D", ("knib", "uden", "begge"), 2),
    "r8": ("4H", "853.J72.AKJ64.86", "742.AKQT98.72.AQ", "SA SK SQ H3", "D", "C", ("knib", "begge", "bonde"), 1),
    "r9": ("4S", "732.86.742.AK643", "AKQJT9.AQ.853.72", "DA DK DQ S4", "C", "H", ("knib", "begge", "uden"), 0),
}
FARVENAVN = {"S": ("spar", "spade"), "H": ("hjerter", "heart"), "D": ("ruder", "diamond"), "C": ("klør", "club")}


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


# Tempo og chancer: én bestemt fortsættelse ad gangen ud fra Nord-Syds kort og det, der er spillet. Planen kigger ikke i
# modpartens hænder: "hoejst" er det højeste kort, modparten har tilbage, og det kan spilføreren regne ud.

def rang(c):
    return t.R.index(c[-1])


def hoejst(st, f):
    return min((rang(c) for q in "EW" for c in st.h[q][f]), default=99)


def runder(st, f):
    """Stik, hvor Nord-Syd har spillet farven ud."""
    return sum(st.hist[i][0] in "NS" and st.hist[i][1][0] == f for i in range(0, len(st.hist), 4))


def knebet(st, f, fra):
    return any(st.hist[i][0] == fra and st.hist[i][1][0] == f for i in range(0, len(st.hist) - len(st.trick), 4))


def makker(p):
    return "S" if p == "N" else "N"


def bekend(st, p, L, top=None, knib=None, billede="Q"):
    """Kortet til et stik, der er i gang (en liste; None: frit). I `top` lægges E og K efter tur, i `knib` lægges `billede`,
    medmindre det næsthøjere kort er lagt. Kommer modparten med knibningsfarven, tages esset: chancen i topfarven er der stadig."""
    q, k = st.trick[0]
    f, mine = k[0], st.h[p][k[0]]
    lagt = [c for _, c in st.trick]
    if q in "EW":
        if f == L:
            return [f + c for c in mine] or None
        if not mine or f not in (knib, t.TRUMF):
            return None
        if f == knib:
            return [f + ("A" if "A" in mine else mine[-1])]
        over = [c for c in mine if rang(c) < min(rang(x) for x in lagt if x[0] == f)]
        return [f + (over[-1] if over and len(st.trick) == 3 and t.vinder(st.trick) in "EW" else mine[-1])]
    if f == knib and billede in mine:
        naeste = t.R[t.R.index(billede) - 1]
        return [f + (naeste if naeste in mine else mine[0]) if f + naeste in lagt else f + billede] if billede == "J" else [f + ("A" if f + "K" in lagt else "Q")]
    if f == t.TRUMF:
        if not mine:
            return None
        if rang(k) < hoejst(st, f) and (rang(k) < 3 or rang(mine[0]) > rang(k)):
            return [f + mine[-1]]
        over = [c for c in mine if rang(c) < min(hoejst(st, f), rang(k))]
        return [f + (over[-1] if over else mine[0])]
    if f == top:
        if not mine:
            return [t.TRUMF + st.h[p][t.TRUMF][0]] if st.h[p][t.TRUMF] else None
        return [f + (mine[0] if mine[0] in "AK" and rang(k) > 1 else mine[-1])]
    return [f + mine[-1]] if mine else None


def over_i_trumf(st, p):
    return [t.TRUMF + st.h[p][t.TRUMF][-1]] if st.h[p][t.TRUMF] and st.h[makker(p)][t.TRUMF] else None


def knib_nu(c, hos, L, billede="Q", via=None):
    """Knibning med det samme fra den anden hånd; derover i trumf eller på esset i farven `via`. Bagefter spilles der frit."""
    fra = makker(hos)

    def plan(st):
        p = st.turn()
        if knebet(st, c, fra):
            return None
        if p not in "NS":
            return []
        if st.trick:
            return bekend(st, p, L, via, c, billede)
        if p == fra:
            return [c + st.h[p][c][-1]] if st.h[p][c] else None
        return [via + st.h[p][via][-1]] if via else over_i_trumf(st, p)

    return plan


def etabler(b, hos, c, L, trumf=2):
    """Trumf højst to gange, og derefter spilles b, til modparten ikke har højere kort i farven."""
    def plan(st):
        p = st.turn()
        kort = st.h[hos][b]
        if not st.trick and (not kort or rang(kort[0]) < hoejst(st, b)):
            return None
        if p not in "NS":
            return []
        if st.trick:
            q, k = st.trick[0]
            if q in "NS" and k[0] == b:
                return [b + st.h[p][b][0 if p == hos else -1]] if st.h[p][b] else None
            return bekend(st, p, L, None, c if q in "EW" else None)
        egne = st.h[p][t.TRUMF]
        if runder(st, t.TRUMF) < trumf and hoejst(st, t.TRUMF) < 99 and egne:
            return [t.TRUMF + (egne[0] if rang(egne[0]) < hoejst(st, t.TRUMF) else egne[-1])]
        if p == hos:
            return [b + kort[0]]
        return [b + st.h[p][b][-1]] if st.h[p][b] else over_i_trumf(st, p)

    return plan


def top_foerst(b, c, L, knib=True, trumf=1):
    """Trumf én gang, E og K i b fra Nord og en tredje runde trumfet hos Syd. Falder damen, eller bliver et kort højt, spilles
    der frit; ellers knibes der i c fra Nord (eller esset tages, når knib er falsk)."""
    def plan(st):
        p = st.turn()
        if not st.trick:
            rest = st.h["N"][b]
            if knebet(st, c, "N") or runder(st, b) >= 2 and rest and rang(rest[0]) < hoejst(st, b) and rest[0] not in "AK":
                return None
        if p not in "NS":
            return []
        if st.trick:
            svar = bekend(st, p, L, b, c)
            return [c + "A"] if svar == [c + "Q"] and not knib and "A" in st.h[p][c] else svar
        egne = st.h[p][t.TRUMF]
        if runder(st, t.TRUMF) < trumf and hoejst(st, t.TRUMF) < 99 and egne:
            return [t.TRUMF + (egne[0] if rang(egne[0]) < hoejst(st, t.TRUMF) else egne[-1])]
        if runder(st, b) < 3 and st.h["N"][b]:
            if p == "N":
                return [b + st.h[p][b][0 if st.h[p][b][0] in "AK" else -1]]
            return [b + st.h[p][b][-1]] if runder(st, b) < 2 and st.h[p][b] else over_i_trumf(st, p)
        return [c + st.h[p][c][-1]] if p == "N" and st.h[p][c] else over_i_trumf(st, p)

    return plan


def efter_tre_stik(nord, syd, vests, antal, seed):
    """Vest har de tre høje kort og trumfen, der er vist, og Øst har bekendt alle tre gange."""
    N, Sd = t.haand(nord), t.haand(syd)
    f = vests[0][0]
    fri = [s + c for s in t.S for c in t.R if c not in N[s] and c not in Sd[s] and s + c not in vests]
    rng = random.Random(seed)
    fundet = 0
    while fundet < antal:
        rng.shuffle(fri)
        W, E = vests + fri[: 13 - len(vests)], fri[13 - len(vests):]
        if sum(c[0] == f for c in E) < 3:
            continue
        saml = lambda cs: {s: "".join(sorted((c[1] for c in cs if c[0] == s), key=t.R.index)) for s in t.S}
        fundet += 1
        yield {"N": N, "S": Sd, "W": saml(W), "E": saml(E)}


def begynd(h, vests):
    """Stillingen, hvor spørgsmålet står: efter udspillet, eller efter Vests tre stik og skiftet til trumf."""
    st = t.St(h, "W", [], 0, []).play(vests[0])
    for k in vests[1:]:
        for q in "NES":
            st = st.play(vests[0][0] + st.h[q][vests[0][0]][-1])
        st = st.play(k)
    return st


def proev(kontrakt, vests, verden, planer):
    t.TRUMF, t.KRAV = kontrakt[1], 6 + int(kontrakt[0])
    tal = [0] * len(planer)
    for h in verden:
        st = begynd(h, vests)
        ud = [t.holder(st, p, {}) for p in planer]
        tal = [a + b for a, b in zip(tal, ud)]
        yield h, ud, tal


def chance_navn(art, b, c):
    B, C = SYMBOL[b], SYMBOL[c]
    da, en = FARVENAVN[b]
    top = (f"{B}E, {B}K og en {da}trumfning", f"The {B}A, {B}K and a {en} ruff")
    return {
        "knib": {"da": f"Knibningen i {C} med det samme", "en": f"The {C} finesse at once"},
        "bonde": {"da": f"Knibningen i {B} med det samme", "en": f"The {B} finesse at once"},
        "uden": {"da": f"{top[0]}, ingen knibning", "en": f"{top[1]}, no finesse"},
        "begge": {"da": f"{top[0]}, derefter knibningen i {C}", "en": f"{top[1]}, then the {C} finesse"},
    }[art]


def byg(i, antal):
    seed = 7
    vests = None
    if i in HOLDUP:
        k, n, s, u, facit = HOLDUP[i]
        f = u[0]
        hos = "N" if "A" in farve(n, f) else "S"
        planer = [es_i_runde(hos, f, r) for r in (1, 2, 3)]
        verden = fordelinger(n, s, u, antal, seed, laengde=5)
        navne = [{"da": f"{SYMBOL[f]}E tages {a} gang", "en": f"Take the {SYMBOL[f]}A the {b} time"} for a, b in NR]
        spm = {"da": f"Vest har fem {SYMBOL[f]}. Hvornår tager du {SYMBOL[f]}E?", "en": f"West has five {SYMBOL[f]}. When do you take the {SYMBOL[f]}A?"}
        svar, plan, typ, neg = GANGE, facit, "holdup", facit == 0
    elif i in TEMPO:
        k, n, s, u, b, hosb, c, hosc, facit, plan = TEMPO[i]
        f = u[0]
        planer = [etabler(b, hosb, c, f), knib_nu(c, hosc, f)]
        verden = fordelinger(n, s, u, antal, seed)
        gange = {1: ("én gang", "once"), 2: ("to gange", "twice")}[2 if i == "t9" else 1]
        navne = [
            {"da": f"{SYMBOL[b]} etableres (modparten får stikket {gange[0]})", "en": f"The {SYMBOL[b]} are set up (the opponents get the lead {gange[1]})"},
            {"da": f"Knibningen i {SYMBOL[c]} med det samme", "en": f"The {SYMBOL[c]} finesse at once"},
        ]
        spm = {"da": "Hvor mange gange kan modparten få stikket, uden at kontrakten er i fare?", "en": "How many times can the opponents get the lead without endangering the contract?"}
        svar, typ, neg = HVOR_MANGE, "tempo", plan == 1
    elif i in CHANCER:
        k, n, s, alle, b, c, arter, facit = CHANCER[i]
        vests = alle.split()
        u = vests[0]
        f = u[0]
        via = b if i == "r9" else None  # i r9 er b bordets eneste indgang
        lav = {"knib": lambda: knib_nu(c, "S", f, via=via), "bonde": lambda: knib_nu(b, "N", f, "J"), "uden": lambda: top_foerst(b, c, f, False), "begge": lambda: top_foerst(b, c, f)}
        planer = [lav[a]() for a in arter]
        verden = efter_tre_stik(n, s, vests, antal, seed)
        navne = [chance_navn(a, b, c) for a in arter]
        spm = {"da": "Du mangler ét stik. Hvordan fortsættes der?", "en": "You need one more trick. How do you continue?"}
        svar, plan, typ, neg = navne, facit, "raekkefoelge", facit == 0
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
    vests = vests or [u]
    for h, ud, tal in proev(k, vests, verden, planer):
        # Lykkes knibningen, holder både den og planen med begge chancer; eksemplet er derfor et spil, hvor knibningen taber.
        if eksempel is None and ud[plan] and (sum(ud) == 1 or i == "r7" and not ud[0]):
            eksempel = h
    t.TRUMF = k[1]
    st = begynd(eksempel, vests)
    vist = [vis(st, p) for p in planer]
    ny = i in TEMPO or i in CHANCER
    forskel = 0.08 if i in CHANCER else 0.15
    ok = (tal[plan] >= 0.75 * antal or i in CHANCER or ny and neg) and all(tal[plan] - x >= forskel * antal for j, x in enumerate(tal) if j != plan)
    andre = [q for q in t.S if q != f and q != k[1]]
    b = FARLIG[i][6] if i in FARLIG else TEMPO[i][4] if i in TEMPO else CHANCER[i][4] if i in CHANCER else andre[0]
    stik = [[c for _, c in st.hist[j : j + 4]] for j in range(0, len(st.hist), 4)]
    return ok, tal, {
        "id": i, "type": typ, "negativ": neg, "kontrakt": k, "pbn": t.pbn(eksempel), "udspil": u, "sekvens": True,
        "stik": [x + [None] * (4 - len(x)) for x in stik], "facit": facit, "plan": plan, "spm": spm, "svar": svar,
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
    for i in ids or [*HOLDUP, *FARLIG, *TEMPO, *CHANCER]:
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
