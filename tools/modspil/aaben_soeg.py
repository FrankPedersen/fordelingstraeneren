"""Søger efter stillinger med åbne kort til hold 3 (docs/specs/SPEC-kortfoering-i-modspil.md, form 3): Deschapelles-kup,
krokodillekup, udgangskort og garder. Et spil spilles med dobbeltdummy, og hver gang en modspiller skal vælge, findes de
stillinger, hvor kun ét kort (eller kort i følge) holder modspillets stik.

    python tools/modspil/aaben_soeg.py [--sek 100] [--fra 0] [--hoejst 7] --ud fil.jsonl
"""
import argparse
import json
import random
import time
from collections import Counter
from multiprocessing import get_context

from endplay.dds import solve_board

from forloeb import FORLOEB
from kf import FARVER, PLADSER, bord, kort, laengde, navn, r, skriv, slaar, trumf, vinder
from soeg import beslutninger, giv, makker, vaelg


def linjen(rng, h, igang, leder, tr, foerste=None):
    """[(leder, [(plads, kort)], vinder)] med dobbeltdummys kort; `foerste` tvinges først. `h` er kortene, der er tilbage
    uden stikket i gang."""
    h = {p: list(k) for p, k in h.items()}
    igang, ud = list(igang), []
    while igang or any(h.values()):
        fuld = {p: h[p] + [k for q, k in igang if q == p] for p in PLADSER}
        p = PLADSER[(PLADSER.index(leder) + len(igang)) % 4]
        if foerste:
            k, foerste = foerste, None
        else:
            v = {navn(c): n for c, n in solve_board(bord(fuld, set(), igang, leder, tr))}
            k = vaelg(rng, p, [x for x in v if v[x] == max(v.values())], h, igang, tr)
        igang.append((p, k))
        h[p].remove(k)
        if len(igang) == 4:
            w = vinder(igang, tr)[0]
            ud.append((leder, igang, w))
            leder, igang = w, []
    return ud


def i_foelge(kortene, ude):
    """Er kortene ligeværdige: samme farve, og ingen andres kort imellem?"""
    k = sorted(kortene, key=r)
    return len({x[0] for x in k}) == 1 and not any(x[0] == k[0][0] and r(k[0]) < r(x) < r(k[-1]) for x in ude)


def art(rng, b, tr):
    p, m, h, v = b['p'], makker(b['p']), b['h'], b['v']
    bedst = max(v.values())
    R = [k for k in v if v[k] == bedst]
    if len(R) == len(v) or len(h[p]) < 3:
        return None
    andre = [k for q in PLADSER if q != p for k in h[q]] + [k for _, k in b['igang']]
    igang, k = b['igang'], min(R, key=r)
    leder = igang[0][0] if igang else p
    if not i_foelge(R, andre):
        return None
    if igang:
        w, wk = vinder(igang, tr)
        if w == m and wk[1] in 'KQJT' and wk[0] != tr and k[0] == wk[0] and slaar(k, wk, tr) and not laengde(h[m], wk[0]):
            return 'krokodille'
    elif k[1] in 'KQ' and k[0] != tr and k[0] + 'KQJT'['KQJT'.index(k[1]) + 1] not in h[p] and any(k[0] + 'A' in h[q] for q in 'NS'):
        l = linjen(rng, h, [], p, tr, k)
        if any(w == m and [c for q, c in s if q == m][0][0] == k[0] for _, s, w in l[1:]):
            return 'deschapelles'
        return None
    if not igang and 3 <= len(h[p]) <= 7 and len({x[0] for x in v}) >= 3:
        # Du er inde: kun én farve er et sikkert udgangskort, og de andre giver et stik væk
        l = linjen(rng, h, [], p, tr, k)
        if l[0][2] != p and all(bedst - v[x] >= 1 for x in v if x not in R) and any(x[1] in 'KQJ' for x in v if x not in R):
            return 'ud-sikkert'
    if igang and len(h[p]) <= 7:
        led = igang[0][1][0]
        forkert = [x for x in v if x not in R]
        w = vinder(igang, tr)
        if k[0] == led and k[1] in 'AKQJ' and not slaar(k, w[1], tr) and any(x[1] not in 'AKQJ' for x in forkert):
            return 'udgang-honnoer'
        if k[0] != led and k[0] != tr and len({x[0] for x in v}) >= 2:
            l = linjen(rng, h, igang, leder, tr, k)
            for i in range(1, len(l) - 1):
                ud = l[i + 1][1][0][1]
                if l[i][2] == p and l[i + 1][0] == p and l[i + 1][2] != p and ud in v and v[ud] < bedst:
                    return 'udgang-gemt'     # det kort, der reddes som udgangskort, kunne være kastet
            ind = 0
            for x in forkert:
                l = linjen(rng, h, igang, leder, tr, x)
                ind += any(w == p for _, _, w in l[1:-1])
            if ind == len(forkert):
                return 'udgang'
            if ind == 0 and len(forkert) >= 2:
                return 'garde'
    return None


def et(arg):
    seed, hoejst, navne = arg
    rng = random.Random(f'aaben{seed}')
    n, fl, h = giv(rng, navne)
    tr = trumf(fl['kontrakt'])
    ud, sete = [], set()
    for b in beslutninger(rng, h, tr, 11):
        if len(b['h'][b['p']]) > hoejst:
            continue
        a = art(rng, b, tr)
        if a and a not in sete:
            sete.add(a)
            igang = b['igang']
            leder = igang[0][0] if igang else b['p']
            fuld = {q: skriv(b['h'][q] + [k for x, k in igang if x == q]) for q in PLADSER}
            bedst = max(b['v'].values())
            k = min((x for x in b['v'] if b['v'][x] == bedst), key=r)
            ud.append(dict(art=a, seed=seed, forloeb=n, tr=tr, plads=b['p'], leder=leder, igang=[x for _, x in igang], v=b['v'], **fuld,
                           linje=[f"{l}:{' '.join(c for _, c in s)}>{w}" for l, s, w in linjen(rng, b['h'], igang, leder, tr, k)]))
    return ud


def vis(x):
    print(f"--- {x['art']}/{x['seed']} {x['forloeb']} trumf {x['tr']} DU {x['plads']} leder {x['leder']} igang {' '.join(x['igang'])} | " + ' '.join(f'{k}={n}' for k, n in sorted(x['v'].items(), key=lambda q: -q[1])))
    print(f"   N {x['N']}  E {x['E']}  S {x['S']}  W {x['W']}")
    print('   ' + ' | '.join(x['linje']), flush=True)


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('--sek', type=float, default=100)
    a.add_argument('--fra', type=int, default=0)
    a.add_argument('--hoejst', type=int, default=7)
    a.add_argument('--forloeb', default=','.join(FORLOEB))
    a.add_argument('--ud', required=True)
    a = a.parse_args()
    t0, n, ud = time.time(), 0, []
    with get_context('fork').Pool(4) as pool:
        for x in pool.imap_unordered(et, ((s, a.hoejst, a.forloeb.split(',')) for s in range(a.fra, a.fra + 10 ** 7)), chunksize=2):
            n += 1
            ud += x
            if time.time() - t0 > a.sek:
                pool.terminate()
                break
    print(f'{n} spil:', dict(Counter(x['art'] for x in ud)))
    with open(a.ud, 'a', encoding='utf-8') as f:
        f.writelines(json.dumps(x) + '\n' for x in ud)
