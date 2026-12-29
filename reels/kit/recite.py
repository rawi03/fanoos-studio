"""recite.py NNN 24:15-17 [more ranges] : lines up the recording (repeats included) with the verbatim Quran text.
Writes NNN/lines.txt (one line per breath: word@start-end in the ORIGINAL clip's seconds) and prints how sure each line is."""
import sys,json,re,glob,os,difflib
n=sys.argv[1]; Q=json.load(open('/home/claude/batch/guide/quran.json'))
R=[]; EN={}
for r in sys.argv[2:]:
    s,a=r.split(':'); a=(a+'-'+a).split('-')[:2]
    for v in range(int(a[0]),int(a[1])+1):
        k=f'{s}:{v}'; EN[k]=Q[k][1]; ws=[w for w in Q[k][0].split()]
        for i,w in enumerate(ws): R.append([w,k,i==len(ws)-1])
def b(w):
    w=re.sub('ٰ','',w); w=re.sub('[^ء-ي]','',w); w=re.sub('[أإآ]','ا',w).replace('ى','ي').replace('ة','ه').replace('ؤ','و').replace('ئ','ي').replace('ء',''); return w.replace('ا','')
RB=[b(r[0]) for r in R]
def sim(x,y):
    if x==y: return 1
    if not x or not y: return .1
    return difflib.SequenceMatcher(None,x,y).ratio()
import os
WS={}
for f in glob.glob(f'/home/claude/clips100/rc/*/{n}_*.wav'):
    v=float(os.path.basename(f)[4:-4]); WS[int(v)]=v
P=[]
for f in sorted(glob.glob(f'/home/claude/clips100/pieces/{n}_*.json')):
    st=float(re.search(r'_(\d+(?:\.\d+)?)\.json',f)[1]); P.append([f,WS[int(st)]])
starts={os.path.basename(f):s for f,s in P}
# true start seconds: names hold them as written by chunk.py
out=[]; prev=0
for f,st in P:
    W=[w for x in json.load(open(f)) for w in x['w'] if re.search('[ء-ي]',w[0])]
    if not W: out.append((st,None,None,0,[])); continue
    B=[b(w[0]) for w in W]; best=None
    for i in range(len(R)):
        m=min(len(R)-i,len(W)*2+2); D=[[0]*(m+1) for _ in range(len(W)+1)]; T={}
        for p in range(1,len(W)+1): D[p][0]=D[p-1][0]-.35; T[p,0]='u'
        for q in range(1,m+1): D[0][q]=D[0][q-1]-.35; T[0,q]='l'
        for p in range(1,len(W)+1):
            for q in range(1,m+1):
                c=[(D[p-1][q-1]+sim(B[p-1],RB[i+q-1])*2-1,'d'),(D[p-1][q]-.35,'u'),(D[p][q-1]-.35,'l')]; D[p][q],T[p,q]=max(c)
        q=max(range(1,m+1),key=lambda q:D[-1][q]); sc=D[-1][q]-(0 if i==prev else .15 if abs(i-prev)<12 else .5)
        if best is None or sc>best[0]: best=(sc,i,i+q,T,q)
    sc,i,j,T,q=best; M={}; p=len(W)
    while p>0 or q>0:
        t=T.get((p,q))
        if t=='d': M[i+q-1]=W[p-1]; p-=1; q-=1
        elif t=='u': p-=1
        elif t=='l': q-=1
        else: break
    K=[]; idx=list(range(i,j))
    a0=min(w[1] for w in W); z0=max(w[2] for w in W)
    for r in idx: K.append([R[r][0],M[r][1] if r in M else None,M[r][2] if r in M else None])
    for k in range(len(K)):
        if K[k][1] is None:
            l=k-1; h=k
            while h<len(K) and K[h][1] is None: h+=1
            A=K[l][2] if l>=0 else max(.3,a0-.3); Z=K[h][1] if h<len(K) else z0+.25
            if Z-A<.12*(h-k) and l>=0: A=K[l][1]+(K[l][2]-K[l][1])*.5; K[l][2]=A
            for u in range(k,h): K[u][1]=A+(Z-A)*(u-k)/(h-k); K[u][2]=A+(Z-A)*(u-k+1)/(h-k)
    conf=sc/max(1,len(W)); out.append((st,i,j,conf,K)); prev=j
os.makedirs(f'/home/claude/batch/{n}',exist_ok=True)
L=[]; seen=set()
for st,i,j,cf,K in out:
    if not K: print(f'{st:7.2f}  NO WORDS HEARD'); L.append(f'# {st:.2f}: no words heard here, listen by level and fix'); continue
    off=st-.3; seen|=set(range(i,j)); L.append('- | '+' '.join(f'{w}@{max(0,a+off):.2f}-{z+off:.2f}' for w,a,z in K)+f' | ({R[i][1]}{" END" if R[j-1][2] else ""}) ')
    print(f'{st:7.2f} {cf:5.2f} {"LOW " if cf<.55 else "    "}{R[i][1]} {" ".join(k[0] for k in K)}{"  ۝" if R[j-1][2] else ""}')
miss=[R[k][0]+'('+R[k][1]+')' for k in range(len(R)) if k not in seen]
print('words of the range never matched:',' '.join(miss) or 'none'); open(f'/home/claude/batch/{n}/lines.txt','w').write('\n'.join(L)+'\n')
