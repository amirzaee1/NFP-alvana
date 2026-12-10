#!/bin/bash
# reel 02 mix. usage: mix.sh music.mp3 offset out.wav
M=${1:-../reel/music/m1.mp3}; OFF=${2:-11}; O=${3:-mix.wav}
S=../reel/sfx/sfx
ffmpeg -v error -y -i voice.wav -ss $OFF -i "$M" \
 -i $S/transition/swell-bell.wav -i $S/impact/soft-thump.wav -i $S/whoosh/soft-long.wav -i $S/whoosh/soft-long.wav \
 -i $S/impact/subdrop-punch.wav -i $S/whoosh/cinematic.wav -i $S/impact/soft-thump.wav -i $S/body/heartbeat.wav \
 -filter_complex "
 [0:a]asplit=2[vo][key];
 [1:a]aresample=48000,afade=t=in:d=1.2,apad=whole_dur=29.5,atrim=0:29.5,volume=-1.5dB,
   volume='if(between(t,20.6,21.6),1.5,1)':eval=frame,
   volume='if(gte(t,23.3),1.35,1)':eval=frame,
   afade=t=out:st=27.0:d=2.5[mus];
 [mus][key]sidechaincompress=threshold=0.035:ratio=4:attack=40:release=450:makeup=1[musd];
 [2:a]adelay=$(( 5140-1205 ))|$(( 5140-1205 )),volume=0.30[sw];
 [3:a]adelay=5140|5140,volume=0.35[lk];
 [4:a]adelay=$(( 10380-573 ))|$(( 10380-573 )),volume=0.22[w1];
 [5:a]adelay=$(( 16000-573 ))|$(( 16000-573 )),volume=0.22[w2];
 [6:a]adelay=19610|19610,volume=0.7[imp];
 [7:a]adelay=$(( 19610-841 ))|$(( 19610-841 )),volume=0.28[cw];
 [8:a]adelay=23500|23500,volume=0.35[th];
 [9:a]adelay=20800|20800,volume=0.5[hb];
 [sw][lk][w1][w2][imp][cw][th][hb]amix=inputs=8:normalize=0,volume=0.9[fx];
 [vo][musd][fx]amix=inputs=3:normalize=0,alimiter=limit=0.89:level=0[pre]
 " -map "[pre]" -ar 48000 pre.wav
ffmpeg -hide_banner -y -i pre.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2> ln.txt
read MI MTP MLRA MTH MOFF < <(python3 -c "
import json;t=open('ln.txt').read();j=json.loads(t[t.rindex('{'):])
print(j['input_i'],j['input_tp'],j['input_lra'],j['input_thresh'],j['target_offset'])")
ffmpeg -v error -y -i pre.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$MI:measured_TP=$MTP:measured_LRA=$MLRA:measured_thresh=$MTH:offset=$MOFF:linear=true -ar 48000 "$O"
ffmpeg -hide_banner -i "$O" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2
