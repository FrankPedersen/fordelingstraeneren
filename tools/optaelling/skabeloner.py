"""Nord-Syds hænder pr. skabelon og det, modspillet gør først. Vests længder (♠♥♦♣) vælger det enkelte spil."""
import random
from motor import *

# `udspil` er stikkene, før spilfører kommer ind; `skift` er farverne, modspillet derefter kan spille i.
SKABELONER = {
    't3': dict(kontrakt='3NT', nord='AK2.5432.AJ4.Q65', syd='Q63.9876.KT5.AKJ', krit='D', trumf=None, behov=9, udspil=['HA', 'HK', 'HQ', 'HJ'], vest={'HA', 'HK', 'HQ', 'HJ'}, orden='SC', skift='SC'),
    't3b': dict(kontrakt='3NT', nord='AK2.543.AJ42.Q65', syd='Q63.9876.KT5.AKJ', krit='D', trumf=None, behov=9, udspil=['HA', 'HK', 'HQ', 'HJ'], vest={'HA', 'HK', 'HQ', 'HJ'}, orden='SC', skift='SC'),
    't4': dict(kontrakt='4S', nord='QJ54.432.KQJ.AJ4', syd='AKT93.75.642.KT5', krit='C', trumf='S', behov=10, udspil=['HA', 'HK', 'DA'], vest={'HA', 'HK', 'DA'}, orden='SD', skift='H'),
    't6': dict(kontrakt='6NT', nord='AKQJ.Q32.AJ4.QJ3', syd='5432.AK4.KT5.K42', krit='D', trumf=None, behov=12, udspil=['CA'], vest={'CA'}, orden='SHC', skift='SHC'),
    't7': dict(kontrakt='7NT', nord='AKQJ.A32.AJ4.Q32', syd='5432.KQ4.KT5.AK5', krit='D', trumf=None, behov=13, udspil=[], vest=set(), orden='SHC', skift='SHC'),
    't7top': dict(kontrakt='7NT', nord='AKQ.A32.AJ43.Q32', syd='54.KQ4.KT652.AK5', krit='D', trumf=None, behov=13, udspil=[], vest=set(), orden='SHC', skift='SHC'),
}


def fyld(sk, ws, seed):
    r = random.Random(seed)
    used = hand(sk['nord']) | hand(sk['syd'])
    rest = [s + x for s in SUITS for x in RANKS if s + x not in used]
    vest, oest = set(sk['vest']), set()
    assert vest <= set(rest)
    for i, s in enumerate(SUITS):
        kort = [c for c in rest if c[0] == s and c not in vest]
        r.shuffle(kort)
        n = ws[i] - sum(c[0] == s for c in sk['vest'])
        assert 0 <= n <= len(kort)
        vest |= set(kort[:n])
        oest |= set(kort[n:])
    assert len(vest) == 13 and len(oest) == 13
    return vest, oest


def nyt(sk, ws, seed):
    if 'haender' in sk:
        vest, oest = hand(sk['haender'][1]), hand(sk['haender'][0])
    else:
        vest, oest = fyld(sk, ws, seed)
    return Spil([hand(sk['nord']), oest, hand(sk['syd']), vest], sk['trumf'], sk['krit'])


def aabn(sp, sk):
    """Modspillets første stik og skiftet, til spilfører er inde."""
    for c in sk['udspil']:
        sp.stik(c)
    if sp.turn not in NS:
        for su in sk['skift']:
            f = sorted((c for c in sp.h[sp.turn] if c[0] == su and not sp.topkort(c)), key=rang)
            if f:
                sp.stik(f[0])
                break
    assert sp.turn in NS


def byg(sk, ws, seed, stop=None):
    sp = nyt(sk, ws, seed)
    vhp = sum(HP.get(c[1], 0) for c in sp.start[W])
    ehp = sum(HP.get(c[1], 0) for c in sp.start[E])
    if 'manus' in sk:
        for t in sk['manus']:
            kort = t.split()
            sp.stik(kort[0], kort[1:])
        return dict(spil=sp, kendt=len(sp.spillet), loft=len(sp.spillet), vhp=vhp, ehp=ehp)
    aabn(sp, sk)
    k = SUITS.index(sk['krit'])
    loft = 13 - max(ws[k], 13 - sum(c[0] == sk['krit'] for c in hand(sk['nord']) | hand(sk['syd'])) - ws[k])
    kendt = None
    while True:
        if kendt is None and len(sp.vest_laengder()) == 1:
            kendt = len(sp.spillet)
        if kendt is not None and (stop is None or len(sp.spillet) >= stop):
            break
        if len(sp.spillet) >= loft:
            return None
        cash(sp, sk['orden'], len(sp.spillet) + 1)
    if any(c[0] == sk['krit'] for t in sp.spillet for _, c in t):
        return None
    return dict(spil=sp, kendt=kendt, loft=loft, vhp=vhp, ehp=ehp)


def byt(sk, m):
    """Samme skabelon med farverne byttet om (m: gammel farve -> ny)."""
    def h(p):
        dele = dict(zip(SUITS, p.split('.')))
        ny = {m.get(s, s): v for s, v in dele.items()}
        return '.'.join(ny[s] for s in SUITS)
    k = lambda c: m.get(c[0], c[0]) + c[1:]
    ud = dict(sk, nord=h(sk['nord']), syd=h(sk['syd']), krit=k(sk['krit']), udspil=[k(c) for c in sk['udspil']], vest={k(c) for c in sk['vest']},
              orden=''.join(k(c) for c in sk['orden']), skift=''.join(k(c) for c in sk['skift']))
    if sk['trumf']:
        ud['trumf'] = k(sk['trumf'])
    return ud


def spejl(sk):
    """Nords og Syds kort i den afgørende farve bytter plads."""
    i = SUITS.index(sk['krit'])
    n, s = sk['nord'].split('.'), sk['syd'].split('.')
    d = len(n[i]) - len(s[i])
    a, b = n[i], s[i]
    n[i], s[i] = b, a
    if d:
        # samme antal kort på hver hånd: flyt det laveste kort med
        n[i], s[i] = (b + a[3:])[:len(a)], a[:len(b)]
    return dict(sk, nord='.'.join(n), syd='.'.join(s))


# Prøvespillet fra specen, skrevet stik for stik.
SKABELONER['p'] = dict(kontrakt='4S', nord='QJ54.432.KQJ.AJ4', syd='AKT93.75.642.KT5', krit='C', trumf='S', behov=10, udspil=[], vest=set(), orden='', skift='',
                       haender=('72.K.T9853.Q9762', '86.AQJT986.A7.83'),
                       manus=['HA H2 HK H5', 'HQ H3 D3 H7', 'HJ H4 D5 S3', 'SA S6 S4 S2', 'SK S8 S5 S7', 'D2 DA DJ D8', 'D7 DQ D9 D4', 'DK DT D6 H6'])
T3B, T6, T7TOP, T7 = SKABELONER['t3b'], SKABELONER['t6'], SKABELONER['t7top'], SKABELONER['t7']
SKABELONER['t3bS'] = byt(T3B, {'D': 'S', 'S': 'D', 'H': 'C', 'C': 'H'})
SKABELONER['t3bC'] = byt(T3B, {'D': 'C', 'C': 'D'})
SKABELONER['t6H'] = byt(T6, {'D': 'H', 'H': 'D'})
SKABELONER['t6C'] = byt(T6, {'D': 'C', 'C': 'S', 'S': 'D'})
SKABELONER['t7S'] = byt(T7, {'D': 'S', 'S': 'H', 'H': 'D'})
