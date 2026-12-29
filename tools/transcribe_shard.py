"""One shard: make a throwaway key, publish the public half, wait for the encrypted clips, transcribe, push text only.
The private key exists only in this runner's memory/disk and dies with it, so clips in the repo stay unreadable."""
import subprocess, os, time, json, glob, tempfile, sys
i = sys.argv[1]; T = tempfile.mkdtemp(); br = f"tx-{i}"
sh = lambda c, **k: subprocess.run(c, shell=True, check=True, **k)
sh(f"openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out {T}/k.pem 2>/dev/null && openssl pkey -in {T}/k.pem -pubout -out {T}/pub.pem")
W = f"{T}/w"; url = f"https://x-access-token:{os.environ['GH_TOKEN']}@github.com/{os.environ['GITHUB_REPOSITORY']}.git"
sh(f"git init -q {W} && cd {W} && git config user.name fanoos-bot && git config user.email bot@users.noreply.github.com && git checkout -q -b {br} && cp {T}/pub.pem . && git add . && git commit -qm key && git push -qf {url} {br}")
from faster_whisper import WhisperModel
m = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=os.cpu_count())
print("model ready", flush=True)
for _ in range(180):
    subprocess.run(f"cd {W} && git fetch -q {url} {br} && git reset -q --hard FETCH_HEAD", shell=True)
    if os.path.exists(f"{W}/clips.enc"): break
    time.sleep(10)
else: sys.exit("clips never arrived")
sh(f"openssl pkeyutl -decrypt -inkey {T}/k.pem -in {W}/key.enc -out {T}/s && openssl enc -d -aes-256-cbc -pbkdf2 -pass file:{T}/s -in {W}/clips.enc -out {T}/c.tar && mkdir {T}/c && tar xf {T}/c.tar -C {T}/c")
os.makedirs(f"{W}/text", exist_ok=True)
for f in sorted(glob.glob(f"{T}/c/*")):
    n = os.path.basename(f).split(".")[0]
    segs, _ = m.transcribe(f, language="ar", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    r = [dict(s=round(s.start,2), e=round(s.end,2), t=s.text.strip(), p=round(s.avg_logprob,2), ns=round(s.no_speech_prob,2),
              w=[[w.word.strip(), round(w.start,2), round(w.end,2), round(w.probability,2)] for w in (s.words or [])]) for s in segs]
    json.dump(r, open(f"{W}/text/{n}.json","w"), ensure_ascii=False); print("done", n, flush=True)
sh(f"cd {W} && git rm -q --cached clips.enc key.enc && rm clips.enc key.enc && git add -A && git commit -qm text && git push -q {url} HEAD:{br}")
