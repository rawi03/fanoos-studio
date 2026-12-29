"""caps_pl.py NNN <clip start s> <DUR> : NNN/lines.txt -> NNN/head.js for Painted Light (DUR, CUES, ENG). Same line format as caps.py."""
import sys,json,subprocess,re
n,off,dur=sys.argv[1:4]; subprocess.run([sys.executable,'/home/claude/batch/caps.py',n,f'/home/claude/batch/{n}/lines.txt','/tmp/w%s.js'%n,off],check=True)
s=open('/tmp/w%s.js'%n).read(); C=json.loads(re.search(r'const CUES = (.*);\nconst ENG',s)[1]); E=json.loads(re.search(r'const ENG = (.*);\n',s)[1]); dur=float(dur)
q=[[max(0,c[0]),min(c[1],dur),' '.join(w[0] for w in c[4]),1,c[4]] for c in C]
open(f'/home/claude/batch/{n}/head.js','w').write("const DUR = %g, NOFADE = true;\nconst HOOK = '', HOOK_END = 0, BIG = ['', -9, -9];\nconst CAP_Y = 250, CREDIT = '', SRC = '';\nconst CUES = %s;\nconst ENG = %s;\n"%(dur,json.dumps(q,ensure_ascii=False),json.dumps([[a[0],a[1],e[2]] for a,e in zip(q,E)],ensure_ascii=False)))
