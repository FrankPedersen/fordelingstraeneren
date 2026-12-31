"""Eksakt søgning uden indsigt i de skjulte kort: hvor mange af de mulige fordelinger kan spilfører vinde i?
Spilfører skal vælge det samme i fordelinger, der ser ens ud; modspillet ser alt (samme forudsætning som Spilplan)."""
from endplay.types import Deal, Player, Denom, Card
from endplay.dds import solve_board
from motor import *

PL = [Player.north, Player.east, Player.south, Player.west]
TR = {None: Denom.nt, 'S': Denom.spades, 'H': Denom.hearts, 'D': Denom.diamonds, 'C': Denom.clubs}


class Loeser:
    def __init__(self, trumf, behov):
        self.trumf, self.behov = trumf, behov
        self.dd, self.memo = {}, {}

    def aaben(self, nsh, lag, trick, tur, vundne):
        """Kan Nord-Syd nå stikkene med åbne kort?"""
        key = (nsh, lag, trick, tur, vundne)
        if key in self.dd:
            return self.dd[key]
        tilbage = len(nsh[0]) + (1 if any(p == N for p, _ in trick) else 0)
        if vundne >= self.behov:
            r = True
        elif vundne + tilbage < self.behov:
            r = False
        else:
            hs = [set(nsh[0]), set(lag[0]), set(nsh[1]), set(lag[1])]
            for p, c in trick:
                hs[p].add(c)
            d = Deal('N:' + ' '.join(pbn(h) for h in hs))
            d.trump = TR[self.trumf]
            d.first = PL[trick[0][0] if trick else tur]
            for _, c in trick:
                d.play(Card(c))
            bedst = max(t for _, t in solve_board(d))
            r = (vundne + bedst >= self.behov) if tur in NS else (vundne + tilbage - bedst >= self.behov)
        self.dd[key] = r
        return r

    def trin(self, trick, tur, vundne, c):
        t = trick + ((tur, c),)
        if len(t) == 4:
            w = vinder(t, self.trumf)
            return (), w, vundne + (w in NS)
        return t, (tur + 1) % 4, vundne

    def tilladt(self, nsh, k, trick, kort):
        """Kortene, Nord-Syd må vælge imellem. Kontrollen af facits spillemåde indsnævrer dem."""
        return kort

    @staticmethod
    def beskaer(front):
        res = []
        for v in sorted(set(front), key=lambda x: -bin(x).count('1')):
            if not any(v | u == u for u in res):
                res.append(v)
        return res

    def front(self, nsh, lag, mask, trick, tur, vundne):
        key = (nsh, tuple(l if mask >> i & 1 else None for i, l in enumerate(lag)), trick, tur, vundne)
        if key in self.memo:
            return self.memo[key]
        ok = 0
        for i, l in enumerate(lag):
            if mask >> i & 1 and self.aaben(nsh, l, trick, tur, vundne):
                ok |= 1 << i
        if ok == 0 or vundne >= self.behov or bin(ok).count('1') == 1:
            r = [ok]
        elif tur in NS:
            k = 0 if tur == N else 1
            andre = set(nsh[1 - k])
            for i, l in enumerate(lag):
                if mask >> i & 1:
                    andre |= l[0] | l[1]
            muligt = list(nsh[k])
            if trick:
                muligt = [c for c in muligt if c[0] == trick[0][1][0]] or muligt
            klasser = []
            for c in sorted(muligt, key=lambda c: (c[0], rang(c))):
                if klasser and klasser[-1][0] == c[0] and not any(o[0] == c[0] and rang(klasser[-1]) < rang(o) < rang(c) for o in andre):
                    klasser[-1] = c
                else:
                    klasser.append(c)
            klasser = self.tilladt(nsh, k, trick, klasser)
            if not klasser:
                return [0]
            r = []
            for c in klasser:
                n2 = list(nsh)
                n2[k] = nsh[k] - {c}
                t, tn, w = self.trin(trick, tur, vundne, c)
                r = self.beskaer(r + self.front(tuple(n2), lag, ok, t, tn, w))
                if ok in r:
                    break
        else:
            k = 0 if tur == E else 1
            af = {}
            for i, l in enumerate(lag):
                if ok >> i & 1:
                    f = [c for c in l[k] if trick and c[0] == trick[0][1][0]] or list(l[k])
                    for c in f:
                        af[c] = af.get(c, 0) | 1 << i
            r = [ok]
            for c, bm in sorted(af.items()):
                l2 = list(lag)
                for i, l in enumerate(lag):
                    if bm >> i & 1:
                        h = list(l)
                        h[k] = l[k] - {c}
                        l2[i] = tuple(h)
                t, tn, w = self.trin(trick, tur, vundne, c)
                sub = self.front(nsh, tuple(l2), bm, t, tn, w)
                r = self.beskaer([a & (v | (ok & ~bm)) for a in r for v in sub])
                if r == [0]:
                    break
        self.memo[key] = r
        return r


def mulige_lag(spil):
    """Alle fordelinger af Østs og Vests resterende kort, der passer med renoncerne."""
    pulje = sorted(spil.h[E] | spil.h[W])
    ud = []
    for ec in itertools.combinations(pulje, len(spil.h[E])):
        e = frozenset(ec)
        w = frozenset(pulje) - e
        if any(c[0] in spil.renonce[E] for c in e) or any(c[0] in spil.renonce[W] for c in w):
            continue
        ud.append((e, w))
    return ud


def bedste(spil, behov):
    lag = mulige_lag(spil)
    l = Loeser(spil.trumf, behov)
    r = l.front((frozenset(spil.h[N]), frozenset(spil.h[S])), tuple(lag), (1 << len(lag)) - 1, (), spil.turn, spil.vundne)
    return max(bin(v).count('1') for v in r), len(lag)
