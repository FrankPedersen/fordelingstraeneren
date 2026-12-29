"""Spillemotoren til Tæl modspillerne ud: regler, manuskriptets automatik og det, der kan ses (SPEC-taelmodspillerne.md)."""
import itertools

N, E, S, W = 0, 1, 2, 3
NS = (N, S)
SUITS = 'SHDC'
RANKS = '23456789TJQKA'
HP = {'A': 4, 'K': 3, 'Q': 2, 'J': 1}


def hand(pbn):
    return {su + r for su, part in zip(SUITS, pbn.split('.')) for r in part}


def pbn(h):
    return '.'.join(''.join(sorted((c[1] for c in h if c[0] == su), key=RANKS.index, reverse=True)) for su in SUITS)


def rang(c):
    return RANKS.index(c[1])


def vinder(trick, trumf):
    bp, bc = trick[0]
    for p, c in trick[1:]:
        if (c[0] == bc[0] and rang(c) > rang(bc)) or (trumf and c[0] == trumf and bc[0] != trumf):
            bp, bc = p, c
    return bp


class Spil:
    def __init__(self, hands, trumf, krit):
        self.start = [set(h) for h in hands]
        self.h = [set(h) for h in hands]
        self.trumf = trumf
        self.krit = krit
        self.kort = []          # alle spillede kort i rækkefølge
        self.turn = W
        self.vundne = 0         # Nord-Syds stik
        self.renonce = {E: set(), W: set()}
        self.spillet = []       # stik som lister af (spiller, kort)

    def ude(self, su):
        return self.h[E] | self.h[W]

    def topkort(self, c):
        """Er kortet højere end alle modpartens kort i farven?"""
        return all(rang(x) < rang(c) for x in self.ude(c[0]) if x[0] == c[0])

    def auto(self, p, trick, onsket):
        for c in onsket:
            if c in self.h[p]:
                if trick:
                    f = {x for x in self.h[p] if x[0] == trick[0][1][0]}
                    if f and c not in f:
                        continue
                return c
        lead = trick[0][1][0]
        f = sorted((c for c in self.h[p] if c[0] == lead), key=rang)
        if f:
            if p in NS:
                nu = vinder(trick, self.trumf)
                topkort = dict(trick)
                if nu in NS and (len(trick) == 3 or self.topkort(topkort[nu])):
                    return f[0]                                  # makker har stikket
                top = [c for c in f if self.topkort(c) and (nu in NS or vinder(trick + [(p, c)], self.trumf) == p)]
                if top:
                    return top[0]                                # billigste topkort
            return f[0]
        if p in NS and self.trumf and lead != self.trumf and vinder(trick, self.trumf) not in NS:
            t = sorted((c for c in self.h[p] if c[0] == self.trumf), key=rang)
            over = [c for c in t if vinder(trick + [(p, c)], self.trumf) == p]
            if over:
                return over[0]
        # afkast: aldrig den afgørende farve eller trumf, hvis andet haves; fra den længste farve
        cand = [c for c in self.h[p] if c[0] != self.krit and c[0] != self.trumf] or [c for c in self.h[p] if c[0] != self.krit] or list(self.h[p])
        if p in NS:
            tabere = [c for c in cand if not self.topkort(c)]
            cand = tabere or cand
        return min(cand, key=lambda c: (-sum(x[0] == c[0] for x in self.h[p]), SUITS.index(c[0]), rang(c)))

    def stik(self, lead, onsket=()):
        p = self.turn
        assert lead in self.h[p], (len(self.spillet) + 1, 'udspil', p, lead, pbn(self.h[p]))
        trick = [(p, lead)]
        self.h[p].remove(lead)
        for i in range(1, 4):
            q = (p + i) % 4
            c = self.auto(q, trick, onsket)
            if c[0] != lead[0] and q in (E, W):
                self.renonce[q].add(lead[0])
            trick.append((q, c))
            self.h[q].remove(c)
        self.turn = vinder(trick, self.trumf)
        self.vundne += self.turn in NS
        self.spillet.append(trick)
        self.kort += [c for _, c in trick]

    def vest_laengder(self):
        """Alle mulige startlængder (Vest) i den afgørende farve ud fra renoncer og antal kort."""
        ew = self.h[E] | self.h[W]
        u = {s: sum(c[0] == s for c in ew) for s in SUITS}
        spillet_w = {s: sum(c[0] == s for c in self.start[W] - self.h[W]) for s in SUITS}
        rng = []
        for s in SUITS:
            if s in self.renonce[W]:
                rng.append([0])
            elif s in self.renonce[E]:
                rng.append([u[s]])
            else:
                rng.append(range(u[s] + 1))
        n = len(self.h[W])
        k = SUITS.index(self.krit)
        return {w[k] + spillet_w[self.krit] for w in itertools.product(*rng) if sum(w) == n}

    def kendt_farve(self, s):
        """Er Vests startlængde i farven s sikker?"""
        k, self.krit = self.krit, s
        r = len(self.vest_laengder()) == 1
        self.krit = k
        return r


def cash(spil, orden, stop):
    """Spilfører tager sine topkort i farverne i `orden`, til `stop` stik er spillet. Den afgørende farve røres ikke."""
    while len(spil.spillet) < stop:
        p = spil.turn
        assert p in NS, ('modspillet er inde', len(spil.spillet))
        mak = (p + 2) % 4
        valg = None
        for su in orden:
            mine = sorted((c for c in spil.h[p] if c[0] == su), key=rang)
            hans = sorted((c for c in spil.h[mak] if c[0] == su), key=rang)
            mt = [c for c in mine if spil.topkort(c)]
            ht = [c for c in hans if spil.topkort(c)]
            ude = [c for c in spil.h[E] | spil.h[W] if c[0] == su]
            if su == spil.trumf and not ude:
                continue
            if mt and (len(mine) <= len(hans) or not ht):
                valg = (mt[-1], [c for c in hans if c not in ht][:1] or hans[:1])
                break
            if ht and mine:
                lav = [c for c in mine if c not in mt] or mine
                valg = (lav[0], ht[-1:])
                break
            if mt:
                valg = (mt[-1], hans[:1])
                break
        assert valg, ('ingen topkort', len(spil.spillet), orden, pbn(spil.h[p]), pbn(spil.h[mak]))
        spil.stik(valg[0], valg[1])
