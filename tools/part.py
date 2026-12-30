"""part.py <reel dir> <i> <n> : makes film.js draw only part i of n (whole frames at 60 fps)"""
import sys,json
D,i,n=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); F=round(json.load(open(D+'/meta.json'))['dur']*60); a,b=F*i//n,F*(i+1)//n
open(D+'/film.js','a').write(f'\n;window.DUR = {b-a} / 60; window.render = t => render(t + {a} / 60);\n'); print('frames',a,b)
