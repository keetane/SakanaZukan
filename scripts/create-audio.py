"""Create original synthetic PCM sound assets; no third-party samples, no BGM."""
import math, random, struct, wave, sys
from pathlib import Path
random.seed(712)
rate=22050
root=Path(__file__).resolve().parent.parent/'public/assets/audio'
root.mkdir(parents=True,exist_ok=True)
def save(name,seconds,sample,sample_rate=rate,gain=15000):
    if '--keys-only' in sys.argv and name not in ('reel','miss'): return
    if '--feedback-only' in sys.argv and name not in ('reel','miss','start'): return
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
for name,duration,freq in [('cast',.35,160),('splash',.35,100),('landing',.38,440)]:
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
# Preserve the previous correct-key waveform exactly as the requested miss sound.
gear_rng=random.Random(4371)
gear_noise=[gear_rng.uniform(-1,1) for _ in range(round(44100*.078))]
def gear(t):
    noise=gear_noise[min(len(gear_noise)-1,int(t*44100))]
    value=0.
    for at in (.003,.025,.047):
        age=t-at
        if age>=0: value+=math.exp(-age/.004)*(.52*math.sin(math.tau*2100*age)+.3*noise)
    return value*min(1,(.078-t)/.008)
save('miss',.078,gear,sample_rate=44100,gain=32767)
# Four dry ratchet detents: a broadband snap and a very short body resonance.
# Quiet gaps and rapid damping keep it mechanical rather than a pitched beep.
click_rng=random.Random(8462)
click_noise=[click_rng.uniform(-1,1) for _ in range(round(44100*.096))]
def ratchet(t):
    index=min(len(click_noise)-1,int(t*44100))
    high=click_noise[index]-.75*click_noise[max(0,index-1)]
    value=0.
    for at,strength in ((.004,1.),(.027,.85),(.050,.95),(.073,.8)):
        age=t-at
        if 0<=age<.008:
            attack=min(1,age/.00015)
            snap=.52*high*math.exp(-age/.0008)
            body=.32*math.sin(math.tau*1250*age)*math.exp(-age/.0015)
            metal=.13*math.sin(math.tau*3900*age)*math.exp(-age/.0006)
            value+=strength*attack*(snap+body+metal)
    return value
save('reel',.096,ratchet,sample_rate=44100,gain=32767)
def horn(t):
    env=min(1,t/.06)*min(1,(.95-t)/.18)
    flutter=.99+.01*math.sin(math.tau*6*t)
    return env*flutter*(.24*math.sin(math.tau*185*t)+.19*math.sin(math.tau*233*t)+.075*math.sin(math.tau*370*t)+.04*math.sin(math.tau*466*t))
save('start',.95,horn,sample_rate=44100,gain=32767)
print('2 key-feedback WAV assets generated' if '--keys-only' in sys.argv else '3 input/start WAV assets generated' if '--feedback-only' in sys.argv else '9 original WAV assets generated')
