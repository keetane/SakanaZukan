"""Create original synthetic PCM sound assets; no third-party samples, no BGM."""
import math, random, struct, wave
from pathlib import Path
random.seed(712)
rate=22050
root=Path(__file__).resolve().parent.parent/'public/assets/audio'
root.mkdir(parents=True,exist_ok=True)
def save(name,seconds,sample,sample_rate=rate,gain=15000):
    with wave.open(str(root/(name+'.wav')),'wb') as w:
        w.setparams((1,2,sample_rate,0,'NONE','not compressed'))
        w.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,sample(i/sample_rate)))*gain)) for i in range(int(sample_rate*seconds))))
last=[0.0]
def ambient(t):
    last[0]=last[0]*.96+(random.random()*2-1)*.04
    return last[0]*(.65+.3*math.sin(t*math.tau/4))
save('waves',4,ambient)
last[0]=0
save('wind',4,lambda t:ambient(t)*.5)
for name,duration,freq in [('cast',.35,160),('splash',.35,100),('reel',.055,580),('miss',.10,170),('landing',.38,440)]:
    def sample(t,d=duration,f=freq,n=name):
        env=math.sin(math.pi*t/d)**2
        noise=(random.random()*2-1)*.45 if n in ('cast','splash') else 0
        return env*(.15*math.sin(math.tau*(f*t+(t*t*400 if n in ('combo','landing') else 0)))+noise)
    save(name,duration,sample)
def coin(t):
    # Original bright rising timbre, without third-party recordings or melodies.
    freq=1174.66 if t<.065 else 1760.
    env=min(1,t/.003)*math.exp(-max(0,t-.065)*18)*min(1,(.28-t)/.015)
    return (math.sin(math.tau*freq*t)+.22*math.sin(math.tau*freq*2*t))*.36*env
save('combo',.28,coin,sample_rate=44100,gain=32767)
print('8 original WAV assets generated')
