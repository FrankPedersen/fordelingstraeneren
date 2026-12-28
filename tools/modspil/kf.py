"""Fælles motor til Kortføring i modspil (docs/specs/SPEC-kortfoering-i-modspil.md).

Et valg er modspillerens ene kort. Kortet regnes over mange fordelinger af de to skjulte hænder, som passer med
meldingerne, makkers udspilsaftaler, de spillede kort og renoncerne; efter kortet spiller alle dobbeltdummy (DDS).
Syd er altid spilfører, og Vest spiller ud. Kort skrives som farve og tegn: 'SA', 'HT', 'C3'.
"""
import json
import sys
from pathlib import Path

import numpy as np
from endplay.dds import solve_all_boards, solve_board
from endplay.types import Card, Deal, Denom, Player

ROD = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROD / 'tools' / 'udspil'))
from krav import opfyldt  # noqa: E402

FARVER, RANG, PLADSER = 'SHDC', 'AKQJT98765432', 'NESW'
PLAYER = {'N': Player.north, 'E': Player.east, 'S': Player.south, 'W': Player.west}
HP = {'A': 4, 'K': 3, 'Q': 2, 'J': 1}
FIL = ROD / 'src' / 'modspil' / 'content' / 'kortfoering.json'


def r(k):
    """0 for esset, 12 for toeren."""
    return RANG.index(k[1])


def kort(haand):
    return [f + x for f, s in zip(FARVER, haand.split('.')) for x in s]


def skriv(kortene):
    return '.'.join(''.join(sorted((k[1] for k in kortene if k[0] == f), key=RANG.index)) for f in FARVER)


def hp(kortene):
    return sum(HP.get(k[1], 0) for k in kortene)


def laengde(kortene, f):
    return sum(k[0] == f for k in kortene)


def tal(kortene):
    """Kortene som krav.py's tal: farve * 13 + valør (0 = toer)."""
    return [FARVER.index(k[0]) * 13 + 12 - r(k) for k in kortene]


def navn(c):
    return str(c).translate(str.maketrans('♠♥♦♣', FARVER))


def trumf(kontrakt):
    return None if kontrakt.endswith('NT') else kontrakt[1]


def slaar(a, b, tr):
    return r(a) < r(b) if a[0] == b[0] else a[0] == tr


def vinder(stik, tr):
    b = stik[0]
    for x in stik[1:]:
        if slaar(x[1], b[1], tr):
            b = x
    return b


def spil_igennem(spillet, tr, foerst='W'):
    """[(plads, kort)] for alle spillede kort, stikket i gang, den, der er i tur, og spilførersidens stik."""
    hist, stik, leder, ns = [], [], foerst, 0
    for k in spillet:
        p = PLADSER[(PLADSER.index(leder) + len(stik)) % 4]
        hist.append((p, k))
        stik.append((p, k))
        if len(stik) == 4:
            leder = vinder(stik, tr)[0]
            ns += leder in 'NS'
            stik = []
    return hist, stik, PLADSER[(PLADSER.index(leder) + len(stik)) % 4], ns, leder


# Makkers udspil: aftalen, som opgaven viser (4.-højeste, top af honnører i følge)

def aftalt(haand, f, tr):
    """Kortet, aftalen giver fra farven `f`; None, når farven ikke spilles ud."""
    k = sorted((x for x in haand if x[0] == f), key=r)
    if not k or f == tr:
        return k[-1] if k else None
    if len(k) == 1 or len(k) == 2:
        return k[0]
    foelge = r(k[1]) == r(k[0]) + 1 and r(k[0]) <= 3
    if tr:
        if foelge:
            return k[0]
        if k[0][1] == 'A':
            return None if len(k) > 1 else k[0]     # der spilles ikke under et es mod farve
    elif foelge and r(k[2]) <= r(k[1]) + 2:
        return k[0]
    if len(k) >= 4:
        return k[3]
    return k[2] if r(k[0]) <= 4 else k[0]


def passer(syd, makker, makkerplads, forloeb, spillet_ud, tr):
    k = forloeb['krav']
    if not opfyldt(tal(syd), k['S']):
        return False
    if k.get('pas') and not opfyldt(tal(makker), {'pas': k['pas']}):
        return False
    if makkerplads == 'W' and spillet_ud and spillet_ud[0] != tr and aftalt(makker, spillet_ud[0], tr) != spillet_ud:
        return False
    return True


def fordelinger(nord, dig, plads, spillet, forloeb, antal, seed, tr, loes=False, loft=400):
    """Fordelinger af Syds og makkers hånd (13 kort hver), der passer med alt, brugeren kan se."""
    N, D = kort(nord), kort(dig)
    mk = 'E' if plads == 'W' else 'W'
    hist, *_ = spil_igennem(spillet, tr)
    fast = {q: [k for p, k in hist if p == q] for q in 'S' + mk}
    ren = {'S': set(), mk: set()}
    for i, (p, k) in enumerate(hist):
        if i % 4 == 0:
            led = k[0]
        elif p in ren and k[0] != led:
            ren[p].add(led)
    # En renonce lægger resten af farven fast hos den anden
    holdt = {'S': [], mk: []}
    ude = [f + x for f in FARVER for x in RANG if f + x not in set(N) | set(D) | set(fast['S']) | set(fast[mk])]
    for a, b in (('S', mk), (mk, 'S')):
        for f in ren[a]:
            holdt[b] += [k for k in ude if k[0] == f]
    fast = {q: fast[q] + holdt[q] for q in fast}
    if any(len(v) > 13 for v in fast.values()):
        return []
    kendte = set(N) | set(D) | set(fast['S']) | set(fast[mk])
    rest = [f + x for f in FARVER for x in RANG if f + x not in kendte]
    n = 13 - len(fast['S'])
    rng = np.random.default_rng(seed)
    point = np.array([HP.get(k[1], 0) for k in rest])
    farver = {f: np.array([k[0] == f for k in rest], dtype=int) for f in FARVER}
    s = forloeb['krav']['S']
    lo, hi = s['hp']
    grund = hp(fast['S'])
    ud, sete = [], set()
    for _ in range(loft):
        orden = np.argsort(rng.random((20000, len(rest))), axis=1)
        syd, mak = orden[:, :n], orden[:, n:]
        ok = np.abs(point[syd].sum(1) + grund - (lo + hi) / 2) <= (hi - lo) / 2
        for f in FARVER:
            antal_f = farver[f][syd].sum(1) + laengde(fast['S'], f)
            if f in s.get('min', {}):
                ok &= antal_f >= s['min'][f]
            if f in s.get('max', {}):
                ok &= antal_f <= s['max'][f]
            if s.get('jaevn'):
                ok &= (antal_f >= 2) & (antal_f <= 5)
            if f in ren['S']:
                ok &= farver[f][syd].sum(1) == 0
            if f in ren[mk]:
                ok &= farver[f][mak].sum(1) == 0
        for i in np.nonzero(ok)[0]:
            a = fast['S'] + [rest[j] for j in syd[i]]
            b = fast[mk] + [rest[j] for j in mak[i]]
            noegle = skriv(a)
            if noegle in sete or not (loes or passer(a, b, mk, forloeb, spillet[0] if spillet else None, tr)):
                continue
            sete.add(noegle)
            ud.append((a, b))
            if len(ud) == antal:
                return ud
        if not ud and _ > 40:
            break
    return ud


def bord(h, brugt, igang, leder, tr):
    d = Deal('N:' + ' '.join(skriv([k for k in h[p] if k not in brugt]) for p in PLADSER))
    d.trump = Denom.find(tr) if tr else Denom.nt
    d.first = PLAYER[leder]
    for _, k in igang:
        d.play(Card(k))
    return d


def regn(nord, dig, plads, spillet, kontrakt, forloeb, antal=1000, seed=1, loes=False):
    """{kort: (modspillets stik i snit, andelen af bet)} for brugerens lovlige kort, og fordelingerne med stikkene."""
    tr, maal = trumf(kontrakt), int(kontrakt[0]) + 6
    mk = 'E' if plads == 'W' else 'W'
    hist, igang, tur, ns, leder = spil_igennem(spillet, tr)
    assert tur == plads, f'{tur} er i tur, ikke {plads}'
    ud = fordelinger(nord, dig, plads, spillet, forloeb, antal, seed, tr, loes)
    brugt = [k for i, (p, k) in enumerate(hist) if i < len(hist) - len(igang)]
    ew = len(hist) // 4 - ns
    borde = [bord({'N': kort(nord), plads: kort(dig), 'S': s, mk: m}, brugt, igang, leder, tr) for s, m in ud]
    pr = []
    for i in range(0, len(borde), 200):
        for loest in solve_all_boards(borde[i:i + 200]):
            pr.append({navn(c): ew + n for c, n in loest})
    if not pr:
        return {}, []
    res = {k: (sum(v[k] for v in pr) / len(pr), sum(v[k] >= 14 - maal for v in pr) / len(pr)) for k in pr[0]}
    return res, [(s, m, v) for (s, m), v in zip(ud, pr)]


# Grænserne (specen, 4.4)
LIGE, BET_LIGE, KLAR, BET_KLAR = 0.1, 0.03, 0.2, 0.05


def facit(res):
    """(rigtige kort, er opgaven klar?). Rigtig: højst 0,1 stik og 3 procentpoint fra det bedste."""
    st, be = max(v[0] for v in res.values()), max(v[1] for v in res.values())
    rigtige = [k for k, (a, b) in res.items() if st - a < LIGE and be - b < BET_LIGE]
    if not rigtige:
        return [], False
    ds, db = min(res[k][0] for k in rigtige), min(res[k][1] for k in rigtige)
    klar = len(rigtige) < len(res) and all(
        (st - a >= KLAR or be - b >= BET_KLAR) and a <= ds and b <= db for k, (a, b) in res.items() if k not in rigtige)
    return rigtige, klar


def indhold():
    return json.loads(FIL.read_text(encoding='utf-8'))
