#!/bin/bash
# music-only stem with the same chain as mix.sh, then voice-over-music report
F=$(awk '/\[1:a\]aresample/,/\[mus\];/' mix.sh | tr -d '\n' | sed -E 's/^ *\[1:a\]//; s/\[mus\];.*$//')
ffmpeg -v error -y -i voice.wav -i ${1:-music/e2.mp3} -filter_complex "[1:a]$(eval echo \"$F\")[mus];[mus][0:a]sidechaincompress=threshold=0.035:ratio=3:attack=40:release=450:makeup=1[musd]" -map "[musd]" mstem.wav
python3 -I -c "
import soundfile as sf,numpy as np
v,sr=sf.read('voice.wav'); m,_=sf.read('mstem.wav')
if m.ndim>1: m=m.mean(1)
n=min(len(v),len(m)); v=v[:n]; m=m[:n]; w=int(0.4*sr)
sp=[];ms=[]
for i in range(0,n-w,w):
  a=20*np.log10(np.sqrt((v[i:i+w]**2).mean())+1e-9); b=20*np.log10(np.sqrt((m[i:i+w]**2).mean())+1e-9)
  ms.append((round(i/sr,1),round(b,1)))
  if a>-28: sp.append((round(i/sr,1),round(a-b,1)))
d=[x[1] for x in sp]; print('median',np.median(d),'p10',round(np.percentile(d,10),1),'p90',round(np.percentile(d,90),1)); print('low:',[x for x in sp if x[1]<7])
print('music rms by 2s:',[x for x in ms[::5]])"
