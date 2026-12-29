"""caps.py <clip no> <lines.txt> <out words.js> [offset] : captions from checked text on measured word times.
line: "i-j | corrected words | English"; token word@a-b sets its own time; '#' starts extra JS lines."""
import sys,json
n,src,out=sys.argv[1:4]; off=float(sys.argv[4]) if len(sys.argv)>4 else 0
W=[w for x in json.load(open(f'/home/claude/clips100/text/{n}.json')) for w in x['w']]
C=[];E=[];X=[]
for l in open(src,encoding='utf8'):
    l=l.rstrip('\n')
    if not l.strip(): continue
    if l[0]=='#': X.append(l[1:]); continue
    r,t,e=[p.strip() for p in l.split('|')]; tk=t.split(); K=[]
    if r!='-':
        a,b=map(int,(r+'-'+r).split('-')[:2]) if '-' in r else (int(r),int(r)); ix=list(range(a,b+1))
    else: ix=[]
    k=0
    for w in tk:
        if '@' in w: w,q=w.split('@'); s,f=map(float,q.split('-')); K.append([w,s-off,f-off]); continue
        if k>=len(ix): sys.exit(f'too few times: {l}')
        s,f=W[ix[k]][1:3]; k+=1; K.append([w,round(s-off,2),round(f-off,2)])
    if k!=len(ix): sys.exit(f'{len(ix)-k} times left over: {l}')
    C.append([round(K[0][1]-.06,2),0,'',0,K]); E.append([0,0,e])
for i,c in enumerate(C):
    end=c[4][-1][2]; nx=C[i+1][0] if i+1<len(C) else 1e9; c[1]=round(min(nx-.02,end+.45),2)
open(out,'w',encoding='utf8').write('\n'.join(X)+'\nconst CUES = '+json.dumps(C,ensure_ascii=False)+';\nconst ENG = '+json.dumps(E,ensure_ascii=False)+';\n')
print(len(C),'cues')
