# Uafhængig kontrol: tolker hver sætning og holder den op mod løserens sidninger i appens data.
# Kørsel fra repoets rod: python3 scripts/tjek-hvorfor.py <fil fra HVORFOR_DUMP> (SPEC-farvebehandling-hvorfor.md).
import json,glob,re,collections,itertools,sys
from math import comb
H={14:'E',13:'K',12:'D',11:'B',10:'10'}
DEF={'esset':14,'kongen':13,'damen':12,'knægten':11,'tieren':10}
LET={v:k for k,v in H.items()}
ORD={'blank':1,'anden':2,'tredje':3,'fjerde':4,'femte':5,'sjette':6,'syvende':7,'ottende':8,'niende':9,'tiende':10}
SMALL={'ingen':0,'en lille':1,'to små':2,'tre små':3,'fire små':4,'fem små':5,'seks små':6,'syv små':7}
sols={}
for f in glob.glob('src/farvebehandling/content/app/side-*.json'):
    for c in json.load(open(f))['combinations']: sols[c['combination']['id']]=c['solution']
def shown(G):
    b=G['leads'][G['best']]; o=sorted(range(len(G['leads'])),key=lambda i:(-G['leads'][i]['value'],i))
    near=[i for i in o if i!=G['best'] and b['value']-G['leads'][i]['value']<=0.005]
    oth=[i for i in o if b['value']-G['leads'][i]['value']>0.005][:3]
    return [G['leads'][i] for i in [G['best']]+near+oth]
def fields(s):
    D=int(s['denominator']); out=[]
    for L,l in enumerate(s['layouts']):
        var=[((),(),1,1)]; small=0; sw=0; ssize=0
        for g,w in zip(s['gaps'],l['west']):
            if not g['size']: continue
            if g['low']>=10:
                cards=list(range(g['high'],g['low']-1,-1))
                var=[(a+p,b+tuple(x for x in cards if x not in p),n,0) for a,b,n,_ in var for p in itertools.combinations(cards,w)]
                ways=comb(g['size'],w); var=[(a,b,n*ways,0) for a,b,n,_ in var]
            else: sw+=w; ssize+=g['size']
        for a,b,ways,_ in var:
            out.append(dict(W=frozenset(a),E=frozenset(b),nw=len(a)+sw,ne=len(b)+ssize-sw,p=int(l['weight'])/D/ways,L=L))
    return out
def honors(tokens): return {LET[t] for t in tokens}
def clause(c,F,n):
    m=re.fullmatch(r'farven sidder (\d+)-(\d+)',c)
    if m:
        a,b=int(m[1]),int(m[2]); assert a+b==n,c
        return {i for i,f in enumerate(F) if min(f['nw'],f['ne'])==b}
    m=re.fullmatch(r'(Vest|Øst) har (.+)',c); side='W' if m[1]=='Vest' else 'E'; rest=m[2]
    op,L=None,None
    m2=re.fullmatch(r'(.+?) (?:(højst|mindst) )?('+'|'.join(ORD)+')',rest)
    if m2: rest,op,L=m2[1],m2[2] or 'x',ORD[m2[3]]
    if rest in DEF: hs={DEF[rest]}
    else: hs=honors(re.findall(r'10|E|K|D|B',rest)); assert re.fullmatch(r'(10|E|K|D|B)((, | og | )(10|E|K|D|B))*',rest),c
    res=set()
    for i,f in enumerate(F):
        if not hs<=f[side]: continue
        k=f['nw'] if side=='W' else f['ne']
        if op is None or (op=='x' and k==L) or (op=='højst' and k<=L) or (op=='mindst' and k>=L): res.add(i)
    return res
def cond(t,F,n):
    out=set()
    for part in t.split(', eller når '):
        m=re.fullmatch(r'farven sidder (.+)',part)
        if m:
            for x in m[1].split(' eller '): out|=clause('farven sidder '+x,F,n)
            continue
        m=re.fullmatch(r'(Øst eller Vest) har (.+)',part)
        if m:
            out|=cond(f'Øst har {m[2]}',F,n)|cond(f'Vest har {m[2]}',F,n); continue
        m=re.fullmatch(r'(Vest|Øst) har (.+)',part); items=m[2].split(' eller ')
        for i,x in enumerate(items):
            if x.split()[0] in ORD or x.split()[0] in ('højst','mindst'):
                head=re.sub(r' (?:(?:højst|mindst) )?(?:'+'|'.join(ORD)+')$','',items[0]); x=head+' '+x
            out|=clause(f'{m[1]} har {x}',F,n)
    return out
def pct(x): return float(x.replace(',','.'))
def hold(t):
    if t in SMALL: return (frozenset(),SMALL[t])
    m=re.fullmatch(r'(.+?) ('+'|'.join(ORD)+')',t)
    rest,L=(m[1],ORD[m[2]]) if m else (t,None)
    hs={DEF[rest]} if rest in DEF else honors(re.findall(r'10|E|K|D|B',rest))
    return (frozenset(hs), L if L else len(hs))
def en2da(t):
    t=re.sub(r'Line (\w) wins, but line (\w) does not,',r'Linje \1 vinder, men ikke linje \2,',t)
    r=t.replace('Lines ','Linje ').replace('Line ','Linje ').replace('Only line','Kun linje').replace('percentage points better than line','procentpoint bedre end linje').replace(' is ',' er ')
    r=r.replace('are equally good','er lige gode').replace('are almost equally good','er næsten lige gode').replace('requires mixed play, so the layouts cannot explain the difference.','kræver blandet spil, så sidningerne kan ikke forklare forskellen.').replace('The chance for lines','Chancen for linje').replace('The chance for line','Chancen for linje').replace('both ','begge ').replace('(all ','(alle ').replace('It wins when','Den vinder, når').replace('wins only on a','vinder kun ved').replace(' split.','.').replace('wins only when','vinder kun, når').replace('It wins in every layout.','Den vinder i alle sidninger.').replace('wins when','vinder når').replace('men ikke linje','men ikke linje').replace('wins in','vinder i').replace('of the layouts','af sidningerne').replace('mostly when West has','mest når Vest har').replace('among others when West has','blandt andet når Vest har').replace('mostly when West has','mest når Vest har').replace('when West has','når Vest har').replace(', or when ',', eller når ').replace('the suit splits','farven sidder').replace('West has','Vest har').replace('East or West has','Øst eller Vest har').replace('East has','Øst har')
    r=re.sub(r'(Kun linje \w) wins,',r'\1 vinder,',r); r=re.sub(r'(Kun linje \w vinder),? (?=når |when |mest |blandt )',r'\1, ',r); r=r.replace(', when ',', når ')
    r=r.replace(', when ',', når ').replace(', in ',', i ').replace(', når ',', når ')
    r=re.sub(r'(men ikke linje \w,) when ',r'\1 når ',r); r=re.sub(r'(men ikke linje \w,) in ',r'\1 i ',r)
    for a,b in [('the ace','esset'),('the king','kongen'),('the queen','damen'),('the jack','knægten'),('the ten','tieren'),('at most','højst'),('at least','mindst'),('singleton','blank'),('doubleton','anden'),('third','tredje'),('fourth','fjerde'),('fifth','femte'),('sixth','sjette'),('seventh','syvende'),('eighth','ottende'),('one small card','en lille'),('two small cards','to små'),('three small cards','tre små'),('four small cards','fire små'),('five small cards','fem små'),('six small cards','seks små'),('seven small cards','syv små'),('none','ingen')]:
        r=r.replace(a,b)
    r=re.sub(r'\bQ\b','D',r); r=re.sub(r'\bJ\b','B',r); r=r.replace(' and ',' og ').replace(' or ',' eller '); r=re.sub(r'(?<!Linje )(?<!linje )\bA\b(?= (og |10|K|D|B)|, )','E',r)
    r=r.replace('East eller Vest har','Øst eller Vest har'); r=re.sub(r'(\d)\.(\d)',r'\1,\2',r).replace('%',' %').replace('  %',' %')
    return r
rows=json.load(open(sys.argv[1])); errs=[]; templ=collections.Counter(); ex={}; endiff=[]
for row in rows:
    t=row['da']
    if not t: templ['(kun én linje)']+=1; continue
    s=sols[row['id']]; G=s['goals'][str(row['goal'])]; ls=shown(G); F=fields(s); n=F[0]['nw']+F[0]['ne']
    tag=f"{row['id']} mål {row['goal']}"
    lead=lambda c: ls[ord(c)-65]['layouts']
    wins=lambda c: {i for i,f in enumerate(F) if lead(c)[f['L']]==1}
    prob=lambda S: sum(F[i]['p'] for i in S)*100
    def err(m): errs.append(f'{tag}: {m} :: {t}')
    def chk_pct(S,p):
        if abs(prob(S)-pct(p))>0.051: err(f'procent {p} men {prob(S):.2f}')
    m=re.match(r'Linje ((?:[A-Z](?:, | og )?)+) er (næsten )?lige gode \((.+)\)\.$',t)
    shape=[]
    if m:
        letters=re.findall('[A-Z]',m[1])
        if len(letters)!=len(ls) or any(ls[0]['value']-l['value']>0.005 for l in ls): err('ikke alle lige gode')
        nums=[pct(x) for x in re.findall(r'(\d+,\d) %',m[3])]
        if bool(m[2])!=(len(set(nums))>1): err('"lige gode" og "næsten lige gode" passer ikke med tallene')
        vals=[l['value']*100 for l in ls]
        if any(abs(a-b)>0.051 for a,b in zip(nums if len(nums)>1 else nums*len(vals),vals)): err('tal')
        shape=['Næsten lige gode' if m[2] else 'Lige gode']
    else:
        m=re.match(r'Linje ([A-Z]) er (\d+,\d) procentpoint bedre end linje ([A-Z])\.(.*)$',t); assert m,t
        a,d,b,rest=m.groups()
        va,vb=ls[ord(a)-65]['value'],ls[ord(b)-65]['value']
        if abs(round(va*1000)-round(vb*1000)-pct(d)*10)>0.5: err('forskel')
        if va<max(l['value'] for l in ls) or vb!=max(l['value'] for l in ls if va-l['value']>0.005): err('forkerte linjer')
        onlyA=wins(a)-wins(b); figure=bool(wins(b)-wins(a)); onlyB=wins(b)-wins(a); said=set()
        rest=rest.strip()
        mixed={chr(65+k) for k,l in enumerate(ls) if not l.get('certified',True)}
        if m:=re.match(r'Chancen for linje ([A-Z](?: og [A-Z])?) kræver blandet spil, så sidningerne kan ikke forklare forskellen\.$',rest):
            if set(m[1].split(' og '))!=mixed&{a,b}: err('forkert blandet linje')
            shape.append('Blandet spil'); rest=''
        elif mixed&{a,b}: err('blandet linje forklares med sidninger')
        else:
            # Sidningerne skal give samme forskel som linjernes chancer, regnet uden afrunding.
            gap=prob(wins(a)-wins(b))-prob(wins(b)-wins(a))
            if abs(gap-100*(va-vb))>0.001: err(f'sidningerne giver {gap:.4f}, linjerne {100*(va-vb):.4f}')
        blandet=not rest and shape[-1:]==['Blandet spil']
        while rest:
            if m:=re.match(r'Den vinder, når (.+?)\.(?= |$)',rest):
                if cond(m[1],F,n)!=wins(a) or onlyB: err('"Den vinder" dækker ikke præcis')
                shape.append('Den vinder, når …'); said.add(a)
            elif m:=re.match(r'Den vinder i alle sidninger\.(?= |$)',rest):
                if len(wins(a))!=len(F) or onlyB: err('"alle sidninger" passer ikke')
                shape.append('Den vinder i alle sidninger'); said.add(a)
            elif m:=re.match(r'Linje ([A-Z]) vinder kun ved (\d+-\d+(?: eller \d+-\d+)?)\.(?= |$)',rest):
                if cond('farven sidder '+m[2],F,n)!=wins(m[1]): err('"kun ved" passer ikke')
                shape.append('Linje vinder kun ved …')
            elif m:=re.match(r'Linje ([A-Z]) vinder kun, når (.+?)\.(?= |$)',rest):
                if cond(m[2],F,n)!=wins(m[1]): err('"vinder kun, når" passer ikke')
                shape.append('Linje vinder kun, når …')
            elif m:=re.match(r'(Kun linje ([A-Z]) vinder|Linje ([A-Z]) vinder, men ikke linje ([A-Z]))(,?) (?=(?:når|i|mest|blandt) )',rest):
                x=m[2] or m[3]; y=b if x==a else a; S=onlyA if x==a else onlyB; said.add(x)
                others=any(lead(chr(65+k))[F[i]['L']]==1 for i in S for k in range(len(ls)) if chr(65+k)!=x)
                others=others or bool(mixed-{x})
                if bool(m[2])==others: err('"Kun" passer ikke med de andre linjer')
                if m[4] and m[4]!=y: err('forkert sammenligningslinje')
                who='Kun bedste' if x==a else 'Kun anden'; pre=m.end(); comma=m[5]
                m2=re.match(r'når (.+?) \((\d+,\d) %\)\.(?= |$)' if figure else r'når ([^%]+?)()\.(?= |$)',rest[pre:])
                if m2:
                    if comma!=',': err('komma')
                    if bool(m2[2])!=figure: err('procent i parentes mangler eller er overflødig')
                    if cond(m2[1],F,n)!=S: err(f'linje {x}: betingelsen dækker ikke præcis')
                    if m2[2]: chk_pct(S,m2[2])
                    shape.append(who+' vinder, når …'); rest=rest[pre+m2.end():].strip(); continue
                m2=re.match(r'(?:i (?P<p>\d+,\d) % af sidningerne(?P<none>\.)?)?(?(none)|(?(p), )(?P<how>mest |blandt andet )?når Vest har (?P<rows>.+?)\.)(?= |$)',rest[pre:]); assert m2,t
                if bool(m2['p'])!=figure: err('procent mangler eller er overflødig')
                if m2['p']: chk_pct(S,m2['p'])
                elif comma!=(',' if m[2] else ','): err('komma')
                if m2['rows']:
                    items=re.findall(r'(?:^|, | eller )(.+?) \((\d+,\d) %\)',m2['rows'])
                    cls=collections.defaultdict(lambda:[0,True])
                    for i,f in enumerate(F):
                        k=(f['W'],f['nw'])
                        if i in S: cls[k][0]+=f['p']*100
                        else: cls[k][1]=False
                    found=sorted(cls.items(),key=lambda kv:-kv[1][0]); found=[(k,v) for k,v in found if v[0]>0]
                    top=[(k,v) for k,v in found if v[1]][:3]
                    if m2['how']!='blandt andet ':
                        if bool(m2['how'])!=(len(found)>len(items)): err('mest')
                        if any(abs(v[0]-found[i][1][0])>0.051 for i,(k,v) in enumerate(top)): err('ikke de største')
                    for (h,p),(k0,v0) in zip(items,top):
                        k=hold(h)
                        if k not in cls or not cls[k][1] or abs(cls[k][0]-pct(p))>0.051 or abs(v0[0]-pct(p))>0.051: err(f'række {h} {p}')
                    if len(items)!=len(top): err('antal rækker')
                    shape.append(who+(' vinder i x %,' if m2['p'] else ' vinder,')+' når Vest har …')
                else: shape.append(who+' vinder i x % (ingen liste)')
                rest=rest[pre+m2.end():].strip(); continue
            else: err('ukendt sætning '+rest); break
            rest=rest[m.end():].strip()
        fractional=any(x not in(0,1) for x in lead(a)+lead(b))
        fractional=fractional or blandet
        if not fractional and onlyB and b not in said: err('anden linjes sidninger mangler')
        if not fractional and onlyA and figure and a not in said: err('bedste linjes sidninger mangler')
        shape=['Forskel']+shape
    key=' + '.join(shape); templ[key]+=1; ex.setdefault(key,[]).append((row['rank'],tag,t))
    if en2da(row['en'])!=t: endiff.append((tag,en2da(row['en']),t))
print('tekster',sum(1 for r in rows if r['da']),'af',len(rows),'fejl',len(errs),'engelsk afviger',len(endiff))
for e in errs[:8]: print(e)
for e in endiff[:5]: print(e)
for k,v in templ.most_common(): print(v,k)
L=[len(r['da']) for r in rows if r['da']]; print('længde max',max(L),'median',sorted(L)[len(L)//2])
sys.exit(1 if errs or endiff else 0)
