import json,numpy as np,subprocess
R=48000; x=np.fromfile('/home/claude/stories/s2.f32',np.float32); W=json.load(open('/home/claude/stories/s2w.json'))
n=480; e=np.sqrt(np.convolve(x**2,np.ones(2400)/2400,'same'))[::n]; d=20*np.log10(e+1e-9); th=np.percentile(d,10)+3.5
q=d<th; runs=[];s=None
for i,v in enumerate(q):
    if v and s is None:s=i
    if (not v) and s is not None: runs.append([s/100,i/100]); s=None
m=[]
for r in runs:
    if m and r[0]-m[-1][1]<.07: m[-1][1]=r[1]
    else: m.append(r)
runs=[r for r in m if r[1]-r[0]>.5]
P=[dict(a=.05,b=46.75,drop=[(10.62,11.6)]),dict(a=46.55,b=90.95,drop=[(67.2,68.72)]),dict(a=90.75,b=133.7,drop=[(100.1,101.6),(117.0,120.9)]),dict(a=133.8,b=189.54,drop=[])]
C=[
 ["0:وذكرتُ 1:لكم 2:القصة|I told you the story","3:التي 4:حدثني 5:بها 6:الثقة|a trusted man told me,","7:في 8:المرأة 9:المريضة|about the sick woman","11:التي 11:رجعوا 12:بها 13:من 15:الحج|they were bringing back from Hajj.","17:ولما 18:كانوا 19:في 20:الرِّيع|When they were in the pass,","22:الجبال 23:المحيطة 24:بالحجاز|the mountains around the Hijaz,","25:ونزلوا 26:ليلة 27:من 28:الليالي|they camped one night.","29:وأصبحوا|In the morning","30:حملوا 31:إبلهم 32:على 33:أنهم 34:يمشون|they loaded their camels to set off.","35:هذا 36:الرجل 37:كان 38:معه 39:أمه 40:مريضة|This man had his sick mother with him,","41:فأراد 42:أن 43:يبقى|so he stayed back","44:ليوطئ 45:لها 46:المكان 47:على 48:الراحلة|to make her seat soft on the camel.","49:فمشى 50:الناس 51:وهو 52:في 53:مكانه|The people left, and he was still there.","54:ولما 56:أحب 57:أن 58:ينتهي 59:من 60:توطئة 61:أمه|When he had settled his mother","62:وركبت 63:مشى|and she was mounted, he set off,","64:فضيّعهم|but he had lost them.","65:ما 66:عرف 67:أين 68:ذهب|He did not know where to go."],
 ["69:دخل 70:مع 71:الرِّيع|He entered the pass,","72:ويمشي 73:ويمشي|walking and walking,","75:ولا 76:يسمع 77:صوت|hearing no sound,","78:ولا 79:حوله 80:أحد|with no one around him,","83:حتى 84:وصل 85:إلى 86:خباء|until he reached a small tent","89:بدو|of Bedouins.","90:ونزل 91:عندهم|He stopped by them","92:وسألهم 93:عن 94:الطريق|and asked them the way.","95:قالوا 96:الطريق 97:وراءك|They said: the way is behind you.","101:لما 102:نزل|When he got down,","104:الله 105:العظيم|Allah the Almighty!","106:ونزّل 107:والدته|and brought his mother down,","108:ماتت 109:في 110:ذلك 111:المكان|she died in that very place.","112:في 113:ذلك 114:المكان|In that place","115:الذي 116:ما 117:كان 118:هو 119:ولا 120:غيره|which neither he nor anyone else","121:يقدر 122:أن 123:يأتي 124:إليه|would have thought to come to.","125:لكن 126:من 127:أجل 128:أن 129:تُحمل 130:هذه 131:المرأة|But so that this woman would be carried","132:إلى 133:أرض 134:موتها|to the land of her death,","135:حصل 136:ما 137:حصل 138:من 139:الأسباب|all of those causes came about.","140:حصل 141:ما 142:حصل 143:من 144:الأسباب|All of those causes came about."],
 ["145:وهكذا 146:أيضا 147:تجدون 148:الحوادث 149:الآن|You find the same in accidents today.","151:الإنسان 152:في 153:البلد|A person is in his town","154:ما 155:يقدر 156:أنه 157:سيموت|and never thinks he will die","158:في 159:مكان 160:ما 161:من 162:البقاع|in some particular spot of land.","164:ولكنه 165:يُنقل|But he is carried","166:إلى 167:المكان 168:الذي 169:يموت 170:فيه|to the place where he will die,","171:حتى 172:إنه 173:يموت 174:في 175:المكان 176:بالضبط|even to the exact spot,","177:على 178:نفس 179:حبات 180:التراب|on the very grains of soil","181:التي 182:قُدِّر 183:أن 184:يموت 185:فيها|on which he is decreed to die.","186:وهذا 187:أمر 188:مشاهد|And this is something we see.","189:في 190:الزمن 191:كذلك|It is the same with time.","195:ما 196:يدري 197:الإنسان 198:متى 200:يموت|No one knows when he will die.","201:ربما 202:يتأخر 203:لحظات|He may be delayed by moments","204:من 205:أجل 206:أن 207:يستكمل|so that he completes","208:زمنه 209:ومدته|his time and his term."],
 ["210:وهذا 211:له 212:شواهد|This has its examples.","213:منها 214:أيضا 215:ما 216:قصصته 217:عليكم|One of them I have told you,","218:ولعل 219:بعضكم 220:لم 221:يحضر|though some of you may not have been here.","222:هنا 223:في 224:عنيزة|Here in Unaizah,","225:حصل 226:أن 227:رجلا|it happened that a man","228:جاء 229:في 230:سيارته 231:مع 232:الطريق 233:العام|came in his car along the main road,","234:وفيه 235:شابان 236:على 237:دباب|and there were two youths on a motorbike","238:قد 239:أتيا 240:من 241:طريق 242:آخر 243:معترض|coming from another road that crossed it.","244:فلما 245:قرب 246:كلٌّ 247:من 250:نقطة 251:الملاقاة|When each came near the meeting point,","252:وقف|he stopped,","253:ينتظر 254:أن 255:يعبر 256:الآخر|waiting for the other to cross.","257:كلٌّ 258:منهم 259:قال|Each of them said:","260:الآخر 261:ما 261:هو 262:بعابر|the other is not crossing.","263:مشوا 264:جميعا|They all moved at once,","265:فصدمت 266:السيارة|and the car struck","267:المؤخر 268:من 269:الشابين|the one at the back of the two","270:اللي 271:على 272:الدباب|on the motorbike,","273:ومات 274:في 275:الحال|and he died at once.","276:لماذا 277:وقف 278:هذه 279:الوقفة|Why did he make that stop,","280:اللحظات|those few moments?","281:من 282:أجل 283:أن 284:يستكمل|So that he would complete","285:الزمن 286:المحدد|the time appointed for him."]]
for k,p in enumerate(P):
    cuts=list(p['drop'])
    for a,b in runs:
        a2,b2=max(a,p['a']),min(b,p['b'])
        if b2-a2>.5 and not any(c<b2 and dd>a2 for c,dd in p['drop']): cuts.append((a2+.2,b2-.22) if b2-a2>.55 else None)
    cuts=sorted(c for c in cuts if c and c[1]-c[0]>.06); seg=[];s=p['a']
    for a,b in cuts: seg.append((s,a)); s=b
    seg.append((s,p['b'])); X=int(.05*R); o=np.zeros(0,np.float32); mp=[]
    for a,b in seg:
        z=x[int(a*R):int(b*R)].copy()
        if len(o): f=np.linspace(0,1,X,dtype=np.float32); z[:X]*=f; o[-X:]=o[-X:]*f[::-1]+z[:X]; mp.append((a,b,(len(o)-X)/R)); o=np.concatenate([o,z[X:]])
        else: z[:480]*=np.linspace(0,1,480); mp.append((a,b,0)); o=z
    def T(t):
        for a,b,c in mp:
            if t<b: return max(t,a)-a+c
        return len(o)/R
    f=np.linspace(1,0,int(.3*R)); o[-len(f):]*=f
    voice=len(o)/R; dur=round(voice+(1.9 if k<3 else 1.2),2); o=np.concatenate([o,np.zeros(int(dur*R)-len(o),np.float32)]).astype(np.float32)
    dd=f'p{k+1}'; subprocess.run(['mkdir','-p',dd]); o.tofile(dd+'/v.f32')
    subprocess.run(f'ffmpeg -v error -y -f f32le -ar 48000 -ac 1 -i {dd}/v.f32 -af "highpass=f=75,afftdn=nr=12:nf=-34:tn=1,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000" -t {dur} {dd}/audio.wav',shell=True,check=True)
    cu=[];en=[]
    for c in C[k]:
        ar,eng=c.split('|'); w=[]
        for it in ar.split(): i,tx=it.split(':'); i=int(i); w.append([tx,round(T(W[i][1]),2),round(T(W[i][2]),2)])
        for j in range(1,len(w)):
            if w[j][1]<=w[j-1][1]: w[j][1]=round(w[j-1][1]+.12,2)
        cu.append([0,0,'',0,w]); en.append([0,0,eng])
    for j,c in enumerate(cu):
        c[0]=round(c[4][0][1]-.06,2); nx=cu[j+1][4][0][1]-.25 if j+1<len(cu) else voice+.1; c[1]=round(min(nx,c[4][-1][2]+.9),2)
    open(dd+'/words.js','w').write(f'const DUR = {dur}, VOICE = {voice:.2f}, PART = {k+1}, PARTS = 4;\nconst CUES = {json.dumps(cu,ensure_ascii=False)};\nconst ENG = {json.dumps(en)};\n')
    print('=====',dd,'voice',round(voice,2),'dur',dur,'of',round(p['b']-p['a'],1)); 
    for c in cu: print(c[0],c[1],' '.join(w[0] for w in c[4]))
