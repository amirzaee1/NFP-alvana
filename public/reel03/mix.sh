#!/bin/bash
# usage: mix.sh music.mp3 out.wav
M=${1:-music/e2.mp3}; O=${2:-mix.wav}
S=../reel/sfx/sfx
ffmpeg -v error -y -i voice.wav -i "$M" \
 -i $S/body/heartbeat.wav -i $S/body/heartbeat.wav -i $S/transition/swell-bell.wav \
 -i $S/whoosh/soft-long.wav -i $S/whoosh/soft-long.wav -i $S/impact/subdrop-punch.wav -i $S/whoosh/cinematic.wav -i $S/impact/soft-thump.wav -i $S/impact/soft-thump.wav -i $S/whoosh/soft-long.wav \
 -filter_complex "
 [0:a]asplit=2[vo][key];
 [1:a]aresample=48000,adelay=760|760,afade=t=in:st=0.7:d=0.8,apad=whole_dur=51,atrim=0:51,volume=${MV:-7}dB,
   volume='if(between(t,28.0,45.2),0.58,1)':eval=frame,
   volume='if(between(t,17.7,19.0),0.32,1)':eval=frame,
   volume='if(between(t,28.5,30.0),0.6,1)':eval=frame,
   volume='if(between(t,32.8,34.0),0.7,1)':eval=frame,
   volume='if(between(t,41.4,43.4),0.7,1)':eval=frame,
   volume='if(between(t,6.0,7.0),0.6,1)':eval=frame,
   volume='if(gte(t,45.2),1.5,1)':eval=frame,
   afade=t=out:st=48.8:d=2.2[mus];
 [mus][key]sidechaincompress=threshold=0.035:ratio=3:attack=40:release=450:makeup=1[musd];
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
 [vo][musd][fx]amix=inputs=3:normalize=0,alimiter=limit=0.89:level=0[pre]
 " -map "[pre]" -ar 48000 pre.wav
ffmpeg -hide_banner -y -i pre.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2> ln.txt
read MI MTP MLRA MTH MOFF < <(python3 -c "
import json,re;t=open('ln.txt').read();j=json.loads(t[t.rindex('{'):])
print(j['input_i'],j['input_tp'],j['input_lra'],j['input_thresh'],j['target_offset'])")
ffmpeg -v error -y -i pre.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$MI:measured_TP=$MTP:measured_LRA=$MLRA:measured_thresh=$MTH:offset=$MOFF:linear=true -ar 48000 "$O"
ffmpeg -hide_banner -i "$O" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2
