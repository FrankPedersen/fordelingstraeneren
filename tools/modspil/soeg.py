"""Finder stillinger til Kortføring: tilfældige spil, der passer med et meldeforløb, spilles rimeligt frem til en
modspillers valg, og valget regnes med skjulte hænder. Kun klare opgaver skrives ud.

    python tools/modspil/soeg.py <tema> [--sek 60] [--fra 0] [--ud fil.jsonl]
"""
import argparse
import json
import random
import time
from multiprocessing import get_context

from endplay.dds import solve_board

from forloeb import FORLOEB
from kf import (FARVER, PLADSER, RANG, aftalt, bord, facit, hp, kort, laengde, opfyldt, passer, r, regn, skriv, slaar, tal,
                trumf, vinder, navn)


def giv(rng, navne):
    """En fordeling og et meldeforløb, som alle fire hænder passer med."""
    alle = [f + x for f in FARVER for x in RANG]
    while True:
        n = rng.choice(navne)
        fl = FORLOEB[n]
        k = fl['krav']
        for _ in range(400):
            rng.shuffle(alle)
            h = {p: alle[i * 13:i * 13 + 13] for i, p in enumerate('SNEW')}
            if not k['S']['hp'][0] <= hp(h['S']) <= k['S']['hp'][1] or not k['N']['hp'][0] <= hp(h['N']) <= k['N']['hp'][1]:
                continue
            if opfyldt(tal(h['S']), k['S']) and opfyldt(tal(h['N']), k['N']) and (
                    not k.get('pas') or all(opfyldt(tal(h[p]), {'pas': k['pas']}) for p in 'EW')):
                return n, fl, h


def udspil(rng, h, tr):
    """Et rimeligt udspil fra Vest: singleton, honnører i følge eller en lang farve."""
    farver = [f for f in FARVER if f != tr and laengde(h, f) and aftalt(h, f, tr)]
    if tr:
        for f in farver:
            if laengde(h, f) == 1 and h and f + 'A' not in h and rng.random() < .7:
                return aftalt(h, f, tr)
    foelge = [f for f in farver if laengde(h, f) >= 3 and aftalt(h, f, tr)[1] in 'AKQ' and any(r(x) == r(aftalt(h, f, tr)) + 1 for x in h if x[0] == f)]
    if foelge:
        return aftalt(h, rng.choice(foelge), tr)
    if not farver:
        return min((k for k in h if k[0] == tr), key=lambda k: -r(k))
    return aftalt(h, max(farver, key=lambda f: (laengde(h, f), f in 'SH', rng.random())), tr)


def vaelg(rng, p, holder, h, igang, tr):
    """Et naturligt kort blandt dem, der holder dobbeltdummys tal."""
    egen, makker = h[p], h[PLADSER[(PLADSER.index(p) + 2) % 4]]
    if igang:
        led = igang[0][1][0]
        b = vinder(igang, tr)
        ens = b[0] in ('NS' if p in 'NS' else 'EW')
        v = [k for k in holder if slaar(k, b[1], tr)]
        if v and not ens:
            return max(v, key=lambda k: (k[0] == led, r(k)))
        return max(holder, key=lambda k: (k[0] != tr or k[0] == led, r(k)))
    farver = sorted({k[0] for k in holder})
    if p in 'NS':
        mod = h['E'] + h['W']
        if tr in farver and laengde(mod, tr):
            f = tr
        else:
            f = max(farver, key=lambda f: (laengde(mod, f) > 0, laengde(egen, f) + laengde(makker, f), rng.random()))
        i = sorted((k for k in holder if k[0] == f), key=r)
        top = min(r(k) for q in PLADSER for k in h[q] if k[0] == f)
        if r(i[0]) == top or (len(i) > 1 and r(i[1]) == r(i[0]) + 1 and r(i[0]) <= 3):
            return i[0]
        return i[-1]
    f = rng.choice(farver)
    i = sorted((k for k in holder if k[0] == f), key=r)
    return i[0] if r(i[0]) <= 3 and len(i) > 1 and r(i[1]) == r(i[0]) + 1 else i[-1]


def beslutninger(rng, h, tr, hoejst, vaelger=vaelg):
    """Giver (spillede kort, plads, stikkene indtil nu, stikket i gang, hænderne) for hver gang, en modspiller skal vælge."""
    h = {p: list(k) for p, k in h.items()}
    foerst = {p: list(k) for p, k in h.items()}
    spillet, brugt, leder, stikkene = [], set(), 'W', []
    for nr in range(1, hoejst + 1):
        igang = []
        for i in range(4):
            p = PLADSER[(PLADSER.index(leder) + i) % 4]
            v = {navn(c): n for c, n in solve_board(bord(foerst, brugt, igang, leder, tr))}
            maks = max(v.values())
            if p in 'EW' and spillet and len(v) > 1:
                yield dict(spillet=list(spillet), p=p, nr=nr, igang=list(igang), h={q: list(k) for q, k in h.items()}, v=v, stik=list(stikkene))
            if not spillet:
                k = udspil(rng, h['W'], tr)
            else:
                k = vaelger(rng, p, [k for k in v if v[k] == maks], h, igang, tr)
            igang.append((p, k))
            spillet.append(k)
            h[p].remove(k)
        brugt |= {k for _, k in igang}
        stikkene.append((leder, igang))
        leder = vinder(igang, tr)[0]


HON = 'AKQJT'
_f = lambda ks, f: sorted((k for k in ks if k[0] == f), key=r)
makker = lambda p: 'E' if p == 'W' else 'W'


# Temaerne: `foer(b, h, tr, fl)` er et hurtigt filter, og `efter(b, rigtige, res)` siger, om svaret hører til temaet
# (True = teknikken er rigtig, False = et modeksempel, None = hører ikke til).

def ind(b):
    return not b['igang'] and b['nr'] >= 2


def t_aktiv(b, h, tr, fl):
    return ind(b) and b['nr'] <= 3


def e_aktiv(b, rigtige, res, tr):
    return len({k[0] for k in rigtige}) == 1 or None


def t_forbind(b, h, tr, fl):
    if tr or not b['igang'] or b['igang'][0][0] not in 'NS' or len(b['igang']) == 2:
        return False
    f = b['igang'][0][1][0]
    mine, bordet = _f(b['h'][b['p']], f), _f(h['N'], f)
    return len(bordet) >= 5 and len(mine) >= 2 and mine[0][1] in 'AK' and slaar(mine[0], vinder(b['igang'], tr)[1], tr)


def e_forbind(b, rigtige, res, tr):
    f = b['igang'][0][1][0]
    top = vinder(b['igang'], tr)[1]
    v = [slaar(k, top, tr) for k in rigtige]
    return True if not any(v) else False if all(v) else None


def t_ruf(b, h, tr, fl):
    return bool(tr) and ind(b) and b['nr'] <= 4


def e_ruf(b, rigtige, res, tr):
    m = makker(b['p'])
    f = {k[0] for k in rigtige}
    if len(f) != 1:
        return None
    f = f.pop()
    if f == tr:
        return None
    lagt = [k for _, t in b['stik'] for q, k in t if q == m]
    fulgt = [k for k in lagt if k[0] == f]
    # makker har spillet farven ud (kort) eller er renonce
    return True if not laengde(b['h'][m], f) and laengde(b['h'][m], tr) and (fulgt or any(t[0][1][0] == f and k[0] != f for _, t in b['stik'] for q, k in t if q == m)) else None


def t_trumfskift(b, h, tr, fl):
    return bool(tr) and ind(b) and b['nr'] <= 4 and laengde(b['h'][b['p']], tr) and any(laengde(h['N'], f) <= 2 for f in FARVER if f != tr)


def e_trumfskift(b, rigtige, res, tr):
    return {k[0] for k in rigtige} == {tr} or None


def t_pres(b, h, tr, fl):
    return bool(tr) and ind(b) and max(laengde(h[p], tr) for p in 'EW') >= 4


def e_pres(b, rigtige, res, tr):
    f = {k[0] for k in rigtige}
    if len(f) != 1 or tr in f:
        return None
    f = f.pop()
    return True if laengde(b['h']['S'], f) == 0 and laengde(b['h']['N'], f) > 0 else None


def t_forfrem(b, h, tr, fl):
    if not tr:
        return False
    if ind(b):
        return True
    if b['igang'] and b['igang'][0][1][0] != tr and laengde(b['h'][b['p']], tr) and not laengde(b['h'][b['p']], b['igang'][0][1][0]):
        return True
    return False


def e_forfrem(b, rigtige, res, tr):
    if not b['igang']:
        f = {k[0] for k in rigtige}
        if len(f) != 1 or tr in f:
            return None
        f, m = f.pop(), makker(b['p'])
        return True if not laengde(b['h']['S'], f) and not laengde(b['h'][m], f) and laengde(b['h'][m], tr) else None
    t = [k[0] == tr for k in rigtige]
    over = vinder(b['igang'], tr)
    if over[1][0] == tr and over[0] in 'NS' and any(slaar(k, over[1], tr) for k in b['h'][b['p']] if k[0] == tr):
        return True if not any(t) else False if all(t) else None         # afslå overtrumfning
    if len(b['igang']) < 3 and all(t) and min(r(k) for k in rigtige) <= 5 and len(rigtige) < laengde(b['h'][b['p']], tr):
        return True      # højt foran spilfører
    return None


def t_daek(b, h, tr, fl):
    if len(b['igang']) != 1 or b['igang'][0][0] not in 'NS' or b['igang'][0][1][1] not in 'KQJT':
        return False
    k = b['igang'][0][1]
    mine = _f(b['h'][b['p']], k[0])
    return len(mine) >= 2 and r(mine[0]) < r(k) and r(mine[-1]) > r(k) and mine[0][1] in 'KQJA'


def e_daek(b, rigtige, res, tr):
    v = [r(k) < r(b['igang'][0][1]) for k in rigtige]
    return True if all(v) else False if not any(v) else None


def t_anden(b, h, tr, fl):
    if len(b['igang']) != 1 or b['igang'][0][0] not in 'NS' or b['igang'][0][1][1] in 'AKQJT':
        return False
    mine = _f(b['h'][b['p']], b['igang'][0][1][0])
    return len(mine) >= 2 and mine[0][1] in 'AKQ' and mine[-1][1] not in HON


def e_anden(b, rigtige, res, tr):
    v = [k[1] in HON for k in rigtige]
    return True if not any(v) else False if all(v) else None


def t_tredje(b, h, tr, fl):
    if len(b['igang']) != 2 or b['igang'][0][0] != makker(b['p']) or b['igang'][0][1][1] in 'AKQJ':
        return False
    mine = _f(b['h'][b['p']], b['igang'][0][1][0])
    top = vinder(b['igang'], tr)[1]
    return len(mine) >= 2 and slaar(mine[0], top, tr) and mine[0][1] in 'AKQJ'


def e_tredje(b, rigtige, res, tr):
    mine = _f(b['h'][b['p']], b['igang'][0][1][0])
    return True if mine[0] in rigtige else False


def t_afblok(b, h, tr, fl):
    if len(b['igang']) not in (2, 3):
        return False
    top = vinder(b['igang'], tr)
    mine = _f(b['h'][b['p']], b['igang'][0][1][0])
    return b['igang'][0][1][0] != tr and len(mine) >= 2 and mine[0][1] in 'AKQJ' and mine[-1][1] not in 'AKQJ' and (
        top[0] == makker(b['p']) or not slaar(mine[0], top[1], tr))


def e_afblok(b, rigtige, res, tr):
    v = [k[1] in 'AKQJ' for k in rigtige]
    return True if all(v) else None


def t_merri(b, h, tr, fl):
    if not ind(b):
        return False
    return any(f + 'A' in b['h']['N'] and f != tr and any(k[0] == f and k[1] in 'KQ' for k in b['h'][b['p']]) for f in FARVER) and any(
        laengde(b['h']['N'], f) >= 4 for f in FARVER if f != tr)


def e_merri(b, rigtige, res, tr):
    return True if len(rigtige) == 1 and rigtige[0][1] in 'KQ' and rigtige[0][0] + 'A' in b['h']['N'] else None


def t_stik1(b, h, tr, fl):
    return b['nr'] == 1 and len(b['igang']) == 2 and b['p'] == 'E' and len(b['v']) > 1


def e_stik1(b, rigtige, res, tr):
    mine = _f(b['h']['E'], b['igang'][0][1][0])
    if not mine:
        return None
    return mine[0] in rigtige


def e_stik1_nej(b, rigtige, res, tr):
    return False if e_stik1(b, rigtige, res, tr) is False else None


# Modeksempler, hvor teknikken ligger lige for, men et andet kort er rigtigt

def t_ruf_nej(b, h, tr, fl):
    """Makker har spillet et højt kort ud fra en kort farve, og det ligner en single."""
    if not tr or not ind(b) or b['nr'] != 2 or b['p'] != 'E':
        return False
    f = b['stik'][0][1][0][1]
    return f[0] != tr and laengde(h['W'], f[0]) <= 3 and f[1] in 'T98765' and laengde(b['h']['E'], f[0]) >= 1


def e_ruf_nej(b, rigtige, res, tr):
    return False if b['stik'][0][1][0][1][0] not in {k[0] for k in rigtige} and len({k[0] for k in rigtige}) == 1 else None


def t_skift_nej(b, h, tr, fl):
    return bool(tr) and ind(b) and b['nr'] <= 3 and laengde(b['h'][b['p']], tr) and any(laengde(h['N'], f) <= 1 for f in FARVER if f != tr)


def e_skift_nej(b, rigtige, res, tr):
    return False if tr not in {k[0] for k in rigtige} and len({k[0] for k in rigtige}) == 1 else None


def t_pres_nej(b, h, tr, fl):
    return bool(tr) and ind(b) and laengde(h[b['p']], tr) >= 4


def e_pres_nej(b, rigtige, res, tr):
    f = b['stik'][0][1][0][1][0]
    return False if f not in {k[0] for k in rigtige} and len({k[0] for k in rigtige}) == 1 and laengde(b['h'][b['p']], f) else None


def t_passiv(b, h, tr, fl):
    return ind(b) and b['nr'] <= 3


def e_passiv(b, rigtige, res, tr):
    """De sikre kort er rigtige, og et udspil væk fra en honnør koster."""
    p = b['p']
    farlige = {k[0] for k in b['h'][p] if k[1] in 'KQJ' and k[0] != tr and k[0] + 'A' not in b['h'][p]}
    f = {k[0] for k in rigtige}
    if f & farlige or not farlige:
        return None
    if any(k[1] in 'AKQ' for k in rigtige):
        return None
    if not any(g == tr or sum(k[0] == g and k[1] in 'AKQJ' for k in b['h']['N']) >= 2 for g in f) or b['stik'][0][1][0][1][0] in f:
        return None
    return True if farlige & {k[0] for k in b['v']} and len(rigtige) < len(b['v']) else None


FARVE = [k for k in FORLOEB if k not in ('NT', 'NT2', '2NT')]
SANS = ['NT', 'NT2', '2NT']
TEMAER = {
    'aktiv': (list(FORLOEB), 3, t_aktiv, e_aktiv),
    'forbind': (SANS, 5, t_forbind, e_forbind),
    'forfrem': (FARVE, 6, t_forfrem, e_forfrem),
    'pres': (FARVE, 6, t_pres, e_pres),
    'ruf': (FARVE, 4, t_ruf, e_ruf),
    'trumfskift': (FARVE, 4, t_trumfskift, e_trumfskift),
    'passiv': (list(FORLOEB), 3, t_passiv, e_passiv),
    'ruf-nej': (FARVE, 2, t_ruf_nej, e_ruf_nej),
    'trumfskift-nej': (FARVE, 3, t_skift_nej, e_skift_nej),
    'pres-nej': (FARVE, 4, t_pres_nej, e_pres_nej),
    'daek': (list(FORLOEB), 5, t_daek, e_daek),
    'anden': (list(FORLOEB), 5, t_anden, e_anden),
    'tredje': (list(FORLOEB), 4, t_tredje, e_tredje),
    'afblok': (list(FORLOEB), 4, t_afblok, e_afblok),
    'merrimac': (SANS, 5, t_merri, e_merri),
    'stik1': (list(FORLOEB), 1, t_stik1, e_stik1),
    'stik1-nej': (list(FORLOEB), 1, t_stik1, e_stik1_nej),
}


def et(arg):
    tema, seed = arg
    navne, hoejst, foer, efter = TEMAER[tema]
    rng = random.Random(seed)
    n, fl, h = giv(rng, navne)
    tr = trumf(fl['kontrakt'])
    ud = []
    for b in beslutninger(rng, h, tr, hoejst):
        if not foer(b, h, tr, fl) or min(b['v'].values()) == max(b['v'].values()):
            continue
        # Hurtigt: kun når det rigtige svar med åbne kort hører til temaet, regnes de skjulte hænder
        bedst = [k for k in b['v'] if b['v'][k] == max(b['v'].values())]
        if efter(b, bedst, None, tr) is None:
            continue
        p = b['p']
        if not passer(h['S'], h[makker(p)], makker(p), fl, b['spillet'][0], tr):
            continue
        res, _ = regn(skriv(h['N']), skriv(h[p]), p, b['spillet'], fl['kontrakt'], fl, antal=120, seed=seed)
        if not res:
            continue
        rigtige, klar = facit(res)
        t = efter(b, rigtige, res, tr) if klar else None
        if t is None:
            continue
        ud.append(dict(tema=tema, seed=seed, forloeb=n, nord=skriv(h['N']), dig=skriv(h[p]), plads=p, spillet=b['spillet'], rigtige=rigtige,
                       teknik=t, res={k: [round(a, 2), round(c, 3)] for k, (a, c) in sorted(res.items(), key=lambda x: -x[1][0])},
                       S=skriv(h['S']), mk=skriv(h[makker(p)])))
        break
    return ud


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('tema', choices=TEMAER)
    a.add_argument('--sek', type=float, default=50)
    a.add_argument('--fra', type=int, default=0)
    a.add_argument('--ud')
    a.add_argument('--proc', type=int, default=4)
    a = a.parse_args()
    t0, fundet, n = time.time(), [], 0
    with get_context('fork').Pool(a.proc) as pool:
        for x in pool.imap_unordered(et, ((a.tema, s) for s in range(a.fra, a.fra + 10 ** 7)), chunksize=2):
            n += 1
            fundet += x
            if time.time() - t0 > a.sek:
                pool.terminate()
                break
    print(f'{a.tema}: {n} spil, {len(fundet)} klare, heraf modeksempler {sum(not f["teknik"] for f in fundet)}')
    if a.ud:
        with open(a.ud, 'a', encoding='utf-8') as f:
            f.writelines(json.dumps(x, ensure_ascii=False) + '\n' for x in fundet)
