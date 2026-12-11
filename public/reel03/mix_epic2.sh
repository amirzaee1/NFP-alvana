#!/bin/bash
# epic mix: n3 cut into 3 parts so its big entrance lands on 28.21 and its hit on 41.69
# usage: MV=3 ./mix_epic.sh [music.mp3] [out.wav]   (also writes mstem.wav = music after ducking)
M=${1:-music2/n3.mp3}; O=${2:-mix.wav}
S=../reel/sfx/sfx
MUS="[1:a]aresample=48000,asplit=3[ma][mb][mc];
 [ma]atrim=0.51:28.69,asetpts=PTS-STARTPTS,afade=t=in:d=0.25,afade=t=out:st=28.16:d=0.02[a1];
 [mb]atrim=28.69:41.51,asetpts=PTS-STARTPTS,rubberband=tempo=0.95104:transients=crisp,afade=t=in:d=0.02,afade=t=out:st=13.45:d=0.02[a2];
 [mc]atrim=41.51,asetpts=PTS-STARTPTS,afade=t=in:d=0.02[a3];
 [a1][a2][a3]concat=n=3:v=0:a=1,apad=whole_dur=51,atrim=0:51,
   equalizer=f=2600:t=q:w=1.1:g=-4,equalizer=f=450:t=q:w=1.0:g=-2,
   volume=${MV:-3}dB,
   volume='${GAIN:-1}':eval=frame,
   afade=t=out:st=49.2:d=1.8[mus];
 [mus][key]sidechaincompress=threshold=0.06:ratio=1.7:attack=30:release=400:makeup=1[musd]"
ffmpeg -v error -y -i voice.wav -i "$M" \
 -i $S/body/heartbeat.wav -i $S/body/heartbeat.wav -i $S/transition/swell-bell.wav \
 -i $S/whoosh/soft-long.wav -i $S/whoosh/soft-long.wav -i $S/impact/subdrop-punch.wav -i $S/whoosh/cinematic.wav -i $S/impact/soft-thump.wav -i $S/impact/soft-thump.wav -i $S/whoosh/soft-long.wav \
 -filter_complex "
 [0:a]apad=whole_dur=51,asplit=3[vo][key][vk];
 $MUS;
 [musd]asplit=2[musm][muss];
 [2:a]adelay=27750|27750,volume=0.55[h1];
 [3:a]adelay=28330|28330,volume=0.45[h2];
 [4:a]adelay=$(( 28210-1205 ))|$(( 28210-1205 )),volume=0.30[sw];
 [5:a]adelay=$(( 5760-573 ))|$(( 5760-573 )),volume=0.22[w1];
 [6:a]adelay=$(( 17790-573 ))|$(( 17790-573 )),volume=0.22[w2];
 [7:a]adelay=41690|41690,volume=0.75[imp];
 [8:a]adelay=$(( 41690-841 ))|$(( 41690-841 )),volume=0.30[cw];
 [9:a]adelay=45600|45600,volume=0.35[th];
 [10:a]adelay=23150|23150,volume=0.32[lk];
 [11:a]adelay=$(( 22270-573 ))|$(( 22270-573 )),volume=0.18[w3];
 [h1][h2][sw][w1][w2][imp][cw][th][lk][w3]amix=inputs=10:normalize=0,volume=0.9[fx];
 [vk]anullsink;
 [vo][musm][fx]amix=inputs=3:normalize=0,alimiter=limit=0.89:level=0[pre]
 " -map "[pre]" -ar 48000 pre.wav -map "[muss]" -ar 48000 mstem.wav
# loudness: gain to -13 LUFS, then a true-peak limiter (no dynamic loudnorm pumping); second pass corrects the limiter's loss
G=0
for k in 1 2; do
  IN=$(ffmpeg -hide_banner -i pre.wav -af "volume=${G}dB,alimiter=limit=0.84:attack=4:release=60:level=disabled,ebur128" -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
  G=$(python3 -c "print(round($G + (-13.0 - ($IN)),2))")
done
ffmpeg -v error -y -i pre.wav -af "volume=${G}dB,alimiter=limit=0.84:attack=4:release=60:level=disabled" -ar 48000 "$O"
ffmpeg -hide_banner -i "$O" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2
python3 -I -c "
import soundfile as sf,numpy as np
v,sr=sf.read('voice.wav'); m,_=sf.read('mstem.wav')
if v.ndim>1: v=v.mean(1)
if m.ndim>1: m=m.mean(1)
n=min(len(v),len(m)); v=v[:n]; m=m[:n]; w=int(0.4*sr); sp=[]; ms=[]
for i in range(0,n-w,w):
  a=20*np.log10(np.sqrt((v[i:i+w]**2).mean())+1e-9); b=20*np.log10(np.sqrt((m[i:i+w]**2).mean())+1e-9); ms.append((round(i/sr,1),round(b,1)))
  if a>-28: sp.append((round(i/sr,1),round(a-b,1)))
d=[x[1] for x in sp]; print('voice-over-music median',np.median(d),'p10',round(np.percentile(d,10),1),'p90',round(np.percentile(d,90),1)); print('low:',[x for x in sp if x[1]<6])
print('music rms/2s:',[x[1] for x in ms[::5]])"
