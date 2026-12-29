"""Tæl spilføreren ned (docs/specs/SPEC-kortfoering-i-modspil.md, form 2): udledningen af Syds fordeling og nøglekortet,
og søgningen efter opgaver, hvor meldinger, udspil og de spillede stik kun passer med én fordeling.

    python tools/modspil/optael.py [--sek 50] [--fra 0] [--ud fil.jsonl]
"""
import argparse
import json
import random
import time
from itertools import combinations, product
from multiprocessing import get_context

from endplay.dds import solve_board

from forloeb import FORLOEB
from kf import FARVER, HP, PLADSER, RANG, aftalt, bord, hp, kort, laengde, navn, passer, skriv, spil_igennem, trumf, vinder

JAEVN = {(4, 3, 3, 3), (4, 4, 3, 2), (5, 3, 3, 2)}


def udled(nord, dig, plads, spillet, fl):
    """(alle Syd-fordelinger, der passer, Syds viste hp, {honnør: 'S', 'M' eller None}). Kun det, brugeren kan se:
    Syds meldinger, renoncerne og udspilsaftalen."""
    tr = trumf(fl['kontrakt'])
    N, D = kort(nord), kort(dig)
    mk = 'E' if plads == 'W' else 'W'
    hist, *_ = spil_igennem(spillet, tr)
    lagt = {q: [k for p, k in hist if p == q] for q in 'S' + mk}
    ren = {'S': set(), mk: set()}
    for i, (p, k) in enumerate(hist):
        if i % 4 == 0:
            led = k[0]
        elif p in ren and k[0] != led:
            ren[p].add(led)
    skjult = [f + x for f in FARVER for x in RANG if f + x not in N + D + lagt['S'] + lagt[mk]]
    muligt = {}
    for f in FARVER:
        s, m, u = laengde(lagt['S'], f), laengde(lagt[mk], f), laengde(skjult, f)
        v = {s} if f in ren['S'] else {s + u} if f in ren[mk] else set(range(s, s + u + 1))
        ud = spillet[0]
        if mk == 'W' and ud[0] == f and f != tr:
            fri, mine = [k for k in skjult if k[0] == f], [k for k in lagt['W'] if k[0] == f]
            v &= {s + u - n for n in range(u + 1) if any(aftalt(mine + list(c), f, tr) == ud for c in combinations(fri, n))}
        muligt[f] = v
    k = fl['krav']['S']
    former = [v for v in product(*(sorted(muligt[f]) for f in FARVER)) if sum(v) == 13
              and all(v[FARVER.index(f)] >= n for f, n in k.get('min', {}).items())
              and all(v[FARVER.index(f)] <= n for f, n in k.get('max', {}).items())
              and (not k.get('jaevn') or tuple(sorted(v, reverse=True)) in JAEVN)]
    vist = hp(lagt['S'])
    hon = [x for x in skjult if x[1] in HP]
    lo, hi = k['hp']
    hos = {x: set() for x in hon}
    for v in product((0, 1), repeat=len(hon)):
        if not lo <= vist + sum(HP[x[1]] for x, a in zip(hon, v) if a) <= hi:
            continue
        # Er en farve kendt, kan en renonce ikke have en honnør i den
        if any((a and x[0] in ren['S']) or (not a and x[0] in ren[mk]) for x, a in zip(hon, v)):
            continue
        if any(all(sum(a for x, a in zip(hon, v) if x[0] == f) + laengde(lagt['S'], f) > n[i] for n in former) for i, f in enumerate(FARVER)):
            continue
        for x, a in zip(hon, v):
            hos[x].add('S' if a else 'M')
    return former, vist, {x: next(iter(s)) if len(s) == 1 else None for x, s in hos.items()}


def et(seed):
    from soeg import giv, udspil, vaelg
    rng = random.Random(f'optael{seed}')
    n, fl, h = giv(rng, list(FORLOEB))
    tr = trumf(fl['kontrakt'])
    foerst = {p: list(k) for p, k in h.items()}
    spillet, brugt, leder, ud = [], set(), 'W', []
    for nr in range(1, 6):
        igang = []
        for i in range(4):
            p = PLADSER[(PLADSER.index(leder) + i) % 4]
            v = {navn(c): t for c, t in solve_board(bord(foerst, brugt, igang, leder, tr))}
            k = udspil(rng, h['W'], tr) if not spillet else vaelg(rng, p, [k for k in v if v[k] == max(v.values())], h, igang, tr)
            igang.append((p, k))
            spillet.append(k)
            h[p].remove(k)
        brugt |= {k for _, k in igang}
        leder = vinder(igang, tr)[0]
        if nr < 3:
            continue
        for p in 'EW':
            m = 'E' if p == 'W' else 'W'
            if not passer(foerst['S'], foerst[m], m, fl, spillet[0], tr):
                continue
            former, vist, hos = udled(skriv(foerst['N']), skriv(foerst[p]), p, spillet, fl)
            if len(former) != 1:
                continue
            # Nøglekortet skal kræve pointene: uden Syds hp-interval kan det ikke afgøres
            uden = dict(fl, krav=dict(fl['krav'], S=dict(fl['krav']['S'], hp=[0, 40])))
            fri = udled(skriv(foerst['N']), skriv(foerst[p]), p, spillet, uden)[2]
            noegler = [x for x in hos if x[1] in 'AKQ' and hos[x] and not fri[x]]
            if not noegler:
                continue
            ud.append(dict(seed=seed, forloeb=n, nord=skriv(foerst['N']), dig=skriv(foerst[p]), plads=p, spillet=list(spillet), form=former[0], vist=vist, hos=hos, noegler=noegler,
                           S=skriv(foerst['S']), mk=skriv(foerst[m])))
        if ud:
            break
    return ud


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('--sek', type=float, default=50)
    a.add_argument('--fra', type=int, default=0)
    a.add_argument('--ud')
    a = a.parse_args()
    t0, n, ud = time.time(), 0, []
    with get_context('fork').Pool(4) as pool:
        for x in pool.imap_unordered(et, range(a.fra, a.fra + 10 ** 7), chunksize=2):
            n += 1
            ud += x
            if time.time() - t0 > a.sek:
                pool.terminate()
                break
    print(f'{n} spil, {len(ud)} opgaver')
    for x in ud:
        x['stik'] = [' '.join(x['spillet'][i:i + 4]) for i in range(0, len(x['spillet']), 4)]
        assert tuple(laengde(kort(x['S']), f) for f in FARVER) == tuple(x['form']), x
        print(x['seed'], x['forloeb'], x['plads'], 'N', x['nord'], 'DIG', x['dig'], '|', ' / '.join(x['stik']), '| S', x['S'], x['form'], 'vist', x['vist'], x['hos'], 'NØGLE', *x['noegler'])
    if a.ud:
        with open(a.ud, 'a', encoding='utf-8') as f:
            f.writelines(json.dumps(x) + '\n' for x in ud)
