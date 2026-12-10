# Conform a VFR / 29.6fps phone segment to clean 30fps without duplicated frames.
# Keeps original frames where one lands on the 30fps grid; fills the rest with optical-flow interpolation.
# usage: conform.py SRC.mp4 START DUR NFRAMES OUT.mp4
import sys, subprocess, json, os, numpy as np, cv2

src, a, d, N, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
W, H = 1080, 1920
tmp = out + ".pass.mkv"
# decode a little extra so the last grid frames have a right-hand neighbour
subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(max(0, a)), "-t", str(d + 0.3), "-i", src,
                "-vf", f"scale={W}:{H}", "-fps_mode", "passthrough", "-an", "-c:v", "ffv1", tmp], check=True)
pts = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "frame=pts_time",
                      "-of", "csv=p=0", tmp], capture_output=True, text=True, check=True).stdout.split()
pts = np.array([float(x) for x in pts if x.strip()])
cap = cv2.VideoCapture(tmp)
frames = []
while True:
    ok, f = cap.read()
    if not ok:
        break
    frames.append(f)
cap.release()
n = min(len(frames), len(pts))
frames, pts = frames[:n], pts[:n]
pts = pts - pts[0]  # segment starts at 0 like the old fps=30 cut

dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
small = lambda f: cv2.cvtColor(cv2.resize(f, (W // 2, H // 2)), cv2.COLOR_BGR2GRAY)
gy, gx = np.mgrid[0:H, 0:W].astype(np.float32)


def flow(i, j):
    f = dis.calc(small(frames[i]), small(frames[j]), None)
    return cv2.resize(f, (W, H)) * 2.0


def interp(i, j, t):
    f01, f10 = flow(i, j), flow(j, i)
    ft0 = -(1 - t) * t * f01 + t * t * f10
    ft1 = (1 - t) * (1 - t) * f01 - t * (1 - t) * f10
    w0 = cv2.remap(frames[i], gx + ft0[..., 0], gy + ft0[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    w1 = cv2.remap(frames[j], gx + ft1[..., 0], gy + ft1[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(w0, 1 - t, w1, t, 0)


enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30",
                        "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-pix_fmt", "yuv420p", out],
                       stdin=subprocess.PIPE)
last = -1
made = 0
for k in range(N):
    t = k / 30.0
    j = int(np.argmin(np.abs(pts - t)))
    if abs(pts[j] - t) <= 0.6 / 30 and j > last:
        fr = frames[j]
        last = j
    else:
        i = int(np.searchsorted(pts, t, side="right") - 1)
        i = max(0, min(i, n - 2))
        if i < last:  # never step backwards in time
            i = min(last, n - 2)
        al = float(np.clip((t - pts[i]) / max(1e-6, pts[i + 1] - pts[i]), 0.05, 0.95))
        fr = interp(i, i + 1, al)
        made += 1
    enc.stdin.write(fr.tobytes())
enc.stdin.close()
enc.wait()
os.remove(tmp)
print(f"{os.path.basename(out)}: {N} frames, {made} interpolated, src frames {n}", flush=True)
