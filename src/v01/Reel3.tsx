import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  OffthreadVideo,
  Sequence,
  continueRender,
  delayRender,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONT_NUM, FONT_TEXT } from "../fonts";
import { CAPTIONS3 as CAPTIONS, TIMELINE3 as TIMELINE, TRACK3 as TRACK } from "./data3";

// Reel 03 = reel 01 with only the «مشت» line swapped (see data3.ts). Emotional reel cut from the live talk footage (5 phone clips → 10 moments).
// Picture: stabilized clips, face-tracked reframe, warm film grade. Sound is mixed outside (out/reel/mix).
export const REEL_FPS = 30;
export const REEL_SEC = 51;
export const REEL03_FRAMES = REEL_SEC * REEL_FPS;
export const REEL03_LOOK = [19.0, 20.6, 21.6, 22.5, 23.2, 23.6, 24.3, 25.2, 26.0, 27.0, 27.8, 0.2, 2.6, 4.5, 7.2, 10.4, 14.8, 19.0, 23.6, 27.0, 28.4, 30.2, 36.2, 38.0, 40.2, 41.8, 42.6, 44.4, 46.2, 48.5, 50.6];

const GOLD = "#F4C86E";
const GOLD_HI = "#FFE2A3";
const BLACK_FONT = "VazirBlack3";

const blackHandle = delayRender("VazirBlack3");
new FontFace(BLACK_FONT, `url('${staticFile("fonts/Vazirmatn-Black.ttf")}') format('truetype')`)
  .load()
  .then((f) => {
    document.fonts.add(f);
    continueRender(blackHandle);
  })
  .catch(() => continueRender(blackHandle));

type ClipCfg = { z: number; punch?: { at: number; to: number }[]; ty?: number; fx?: number; fy?: number; push?: number };
// z = base zoom; punch = timeline seconds where the frame punches in (masks jump cuts, lands key words)
const CFG: Record<string, ClipCfg> = {
  c01: { z: 1.22 },
  c02: { z: 1.32 },
  c03: { z: 1.12 },
  c04: { z: 1.34 },
  c05: { z: 1.14, punch: [{ at: 15.5, to: 1.3 }] },
  c06: { z: 1.18 },
  d06: { z: 1.14, ty: 0.32 },
  e711a: { z: 1.45, ty: 0.27, push: 0.05 },
  e711b: { z: 2.0, ty: 0.33, push: 0.09 },
  c06b: { z: 1.9, ty: 0.34 },
  c07: { z: 1.85, ty: 0.38 },
  c08: { z: 1.3, punch: [{ at: 37.05, to: 1.46 }] },
  c09: { z: 1.25, punch: [{ at: 41.69, to: 1.7 }] },
  c10: { z: 1.36 },
};

const SECTION_STARTS = [5.76, 17.79];
const CLIMAX = 28.21;
const HERO = { s: 41.69, e: 43.3 };
const END_START = TIMELINE.endStart;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const ClipView: React.FC<{ id: string; ckey: string; dir: string; kind: string; fileIn: number; start: number; dur: number }> = ({ id, ckey, dir, kind, fileIn, start, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = start + frame / fps;
  const cfg = CFG[ckey];
  const tr = TRACK[id];
  let fx = cfg.fx ?? 0.5;
  let fy = cfg.fy ?? 0.5;
  if (tr && cfg.fx === undefined) {
    const idx = clamp(Math.round(fileIn * fps) + frame, 0, tr.x.length - 1);
    fx = tr.x[idx];
    fy = tr.y[idx];
  }

  let z = id === "c01" ? Math.max(clamp(0.2 / tr.w[clamp(Math.round(fileIn * fps) + frame, 0, tr.w.length - 1)], cfg.z, 2.3), interpolate(t, [0, 3.1], [2.25, 1.35], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.sin) })) : cfg.z;
  for (const p of cfg.punch ?? []) {
    z *= interpolate(t, [p.at - 0.05, p.at + 0.18], [1, p.to / z], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
  }
  // slow push through the whole shot + a tiny settle on each cut
  z *= 1 + (cfg.push ?? (kind === "p" ? 0.1 : 0.04)) * (frame / (dur * fps));
  z *= interpolate(frame, [0, 5], [1.035, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });

  const targetY = cfg.ty ?? 0.36;
  let tx = clamp(540 - z * fx * 1080, 1080 - z * 1080, 0);
  let ty = clamp(targetY * 1920 - z * fy * 1920, 1920 - z * 1920, 0);

  // impact shake on «نوبت منه»
  if (t >= HERO.s && t < HERO.s + 0.4) {
    const k = 1 - (t - HERO.s) / 0.4;
    tx = clamp(tx + Math.sin(frame * 2.7) * 16 * k, 1080 - z * 1080, 0);
    ty = clamp(ty + Math.cos(frame * 3.1) * 12 * k, 1920 - z * 1920, 0);
  }
  const blur = SECTION_STARTS.some((s) => Math.abs(s - start) < 0.01) ? interpolate(frame, [0, 9], [10, 0], { extrapolateRight: "clamp" }) : 0;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          width: 1080,
          height: 1920,
          transformOrigin: "0 0",
          transform: `translate(${tx}px, ${ty}px) scale(${z})`,
          filter: `contrast(1.09) saturate(0.84) brightness(0.97) sepia(0.10)${blur ? ` blur(${blur}px)` : ""}`,
        }}
      >
        {kind === "p" ? (
          <Img src={staticFile(`${dir}/${id}.jpg`)} style={{ width: 1080, height: 1920, objectFit: "cover" }} />
        ) : (
          <OffthreadVideo src={staticFile(`${dir}/${id}.mp4`)} startFrom={Math.round(fileIn * fps)} muted style={{ width: 1080, height: 1920 }} />
        )}
      </div>
    </AbsoluteFill>
  );
};


// Where the «مشت» line used to be: a gold guard-frame closes and locks around him on «این تصویر مالِ منه».
const GUARD_IN = 22.27;
const LOCK = 23.15;
const GuardFrame: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < GUARD_IN || t > 24.65) return null;
  const draw = interpolate(t, [GUARD_IN, GUARD_IN + 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const lock = spring({ frame: frame - Math.round(LOCK * fps), fps, config: { damping: 9, stiffness: 190, mass: 0.6 } });
  const s = t < LOCK ? interpolate(t, [GUARD_IN, LOCK], [1.18, 1.08]) : interpolate(lock, [0, 1], [1.08, 1.0]);
  const glow = t < LOCK ? 0.35 : interpolate(t, [LOCK, LOCK + 0.25, LOCK + 1.2], [1, 0.75, 0.45], { extrapolateRight: "clamp" });
  const out = interpolate(t, [24.3, 24.62], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const L = 130 * draw;
  const W = 7;
  const corner = (k: number) => {
    const right = k === 1 || k === 3;
    const bottom = k >= 2;
    return (
      <React.Fragment key={k}>
        <div style={{ position: "absolute", [right ? "right" : "left"]: 0, [bottom ? "bottom" : "top"]: 0, width: L, height: W, background: GOLD, borderRadius: 4 }} />
        <div style={{ position: "absolute", [right ? "right" : "left"]: 0, [bottom ? "bottom" : "top"]: 0, width: W, height: L, background: GOLD, borderRadius: 4 }} />
      </React.Fragment>
    );
  };
  return (
    <AbsoluteFill style={{ opacity: out, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 150, top: 300, width: 780, height: 900, transform: `scale(${s})`, filter: `drop-shadow(0 0 ${10 + 26 * glow}px rgba(255,196,100,${0.5 + 0.4 * glow}))` }}>
        {[0, 1, 2, 3].map(corner)}
        {t >= LOCK ? <div style={{ position: "absolute", inset: 0, border: `2px solid rgba(244,200,110,${0.32 * Math.min(1, lock * 1.4)})`, borderRadius: 6 }} /> : null}
      </div>
    </AbsoluteFill>
  );
};

const Grade: React.FC = () => {
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* warm highlights / cool shadows */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,176,90,0.10) 0%, rgba(255,150,70,0.04) 45%, rgba(18,26,48,0.16) 100%)", mixBlendMode: "soft-light" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 40%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.58) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 16%, rgba(0,0,0,0) 56%, rgba(0,0,0,0.62) 84%, rgba(0,0,0,0.78) 100%)" }} />
    </AbsoluteFill>
  );
};

const Flashes: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  let white = 0;
  for (const s of SECTION_STARTS) white = Math.max(white, interpolate(t, [s - 0.03, s, s + 0.3], [0, 0.5, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  for (const [s0, a0, d0] of [[LOCK, 0.5, 0.35], [GUARD_IN, 0.22, 0.4], [24.49, 0.28, 0.4]] as const) white = Math.max(white, interpolate(t, [s0 - 0.03, s0, s0 + d0], [0, a0, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  white = Math.max(white, interpolate(t, [HERO.s - 0.02, HERO.s, HERO.s + 0.22], [0, 0.85, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  // the breath before the climax: dip to black, then rise on «خدا منتظره»
  const black = Math.max(
    interpolate(t, [CLIMAX - 0.35, CLIMAX], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) *
      interpolate(t, [CLIMAX, CLIMAX + 0.6], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    interpolate(t, [REEL_SEC - 0.45, REEL_SEC], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
  );
  // hero darkening
  const dark = interpolate(t, [HERO.s, HERO.s + 0.15, HERO.e - 0.2, HERO.e], [0, 0.5, 0.5, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <>
      <AbsoluteFill style={{ background: "#000", opacity: Math.max(black, dark) }} />
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #fff6e0 0%, #ffd58a 60%, #e9a450 100%)", opacity: white, mixBlendMode: "screen" }} />
    </>
  );
};

const SECTIONS = [
  { s: 0.15, n: "۰۱", label: "شک" },
  { s: 5.9, n: "۰۲", label: "باور" },
  { s: 17.95, n: "۰۳", label: "تصویر" },
  { s: 28.7, n: "۰۴", label: "لحظه" },
];

const SectionTag: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sec = SECTIONS.find((x) => t >= x.s && t < x.s + 2.6);
  if (!sec) return null;
  const k = (t - sec.s) / 2.6;
  const op = interpolate(k, [0, 0.12, 0.8, 1], [0, 1, 1, 0]);
  const lw = interpolate(k, [0, 0.35], [0, 120], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: "absolute", top: 210, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", opacity: op }}>
      <div style={{ fontFamily: FONT_TEXT, fontSize: 40, color: GOLD, letterSpacing: 6, direction: "rtl" }}>{sec.n}</div>
      <div style={{ width: lw, height: 2, background: GOLD, margin: "10px 0 12px", boxShadow: `0 0 12px ${GOLD}` }} />
      <div style={{ fontFamily: BLACK_FONT, fontSize: 62, color: "#fff", direction: "rtl", textShadow: "0 3px 14px rgba(0,0,0,.6)", transform: `translateY(${interpolate(k, [0, 0.15], [10, 0], { extrapolateRight: "clamp" })}px)` }}>
        {sec.label}
      </div>
    </div>
  );
};

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t >= HERO.s - 0.08 && t < HERO.e) return null;
  const p = CAPTIONS.find((c) => t >= c.s - 0.06 && t < c.hold);
  if (!p) return null;
  const out = interpolate(t, [p.hold - 0.12, p.hold], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 1235, left: 50, width: 980, display: "flex", flexWrap: "wrap", justifyContent: "center", direction: "rtl", columnGap: 22, rowGap: 4, opacity: out }}>
      {p.w.map((w, i) => {
        const a = interpolate(t, [w.s - 0.06, w.s + 0.1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const active = t >= w.s - 0.02 && t < w.e + 0.08;
        const color = active ? GOLD_HI : w.k ? GOLD : "#ffffff";
        const sc = active ? 1.07 : 1;
        return (
          <span
            key={i}
            style={{
              fontFamily: BLACK_FONT,
              fontSize: w.k ? 96 : 84,
              lineHeight: 1.32,
              color,
              opacity: a,
              display: "inline-block",
              transform: `translateY(${(1 - a) * 22}px) scale(${sc})`,
              filter: `blur(${(1 - a) * 6}px)`,
              textShadow: active
                ? `0 0 3px rgba(0,0,0,0.9), 0 0 26px rgba(255,200,110,0.5), 0 4px 16px rgba(0,0,0,0.8)`
                : "0 0 3px rgba(0,0,0,0.9), 0 0 12px rgba(0,0,0,0.7), 0 4px 18px rgba(0,0,0,0.7)",
              WebkitTextStroke: "1.5px rgba(0,0,0,0.35)",
            }}
          >
            {w.t}
          </span>
        );
      })}
    </div>
  );
};

const Hero: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < HERO.s || t >= HERO.e) return null;
  const f = frame - Math.round(HERO.s * fps);
  const sp = spring({ frame: f, fps, config: { damping: 11, stiffness: 140, mass: 0.7 } });
  const op = interpolate(t, [HERO.e - 0.2, HERO.e], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const second = spring({ frame: f - Math.round(0.36 * fps), fps, config: { damping: 12, stiffness: 160 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: op }}>
      <div style={{ position: "absolute", top: 1060, display: "flex", gap: 40, direction: "rtl" }}>
        <span style={{ fontFamily: FONT_NUM, fontSize: 250, color: "#fff", transform: `scale(${interpolate(sp, [0, 1], [1.7, 1])})`, opacity: Math.min(1, sp * 1.6), textShadow: "0 10px 40px rgba(0,0,0,.6)" }}>نوبت</span>
        <span
          style={{
            fontFamily: FONT_NUM,
            fontSize: 250,
            color: GOLD,
            transform: `scale(${interpolate(second, [0, 1], [1.8, 1])})`,
            opacity: Math.min(1, second * 1.6),
            textShadow: `0 0 50px rgba(255,190,90,.65), 0 10px 40px rgba(0,0,0,.6)`,
          }}
        >
          منه
        </span>
      </div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const fadeIn = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: "clamp" });
  const kb = interpolate(frame, [0, durationInFrames], [1.06, 1.16]);
  const big = spring({ frame: frame - 10, fps, config: { damping: 14, stiffness: 110 } });
  const sub = interpolate(t, [1.2, 1.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const line = interpolate(t, [0.6, 1.6], [0, 360], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ opacity: fadeIn, background: "#000" }}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <OffthreadVideo src={staticFile("reel03/e017.mp4")} startFrom={14} muted style={{ width: 1080, height: 1920, objectFit: "cover", transformOrigin: "50% 25%", transform: `scale(${kb})`, filter: "blur(9px) brightness(0.42) saturate(0.8) sepia(0.15)" }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 60% at 50% 48%, rgba(255,180,90,0.10), rgba(0,0,0,0.55) 100%)" }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", direction: "rtl" }}>
        <div style={{ fontFamily: FONT_NUM, fontSize: 210, color: GOLD, transform: `translateY(${interpolate(big, [0, 1], [60, -40])}px) scale(${interpolate(big, [0, 1], [0.9, 1])})`, opacity: big, textShadow: "0 0 60px rgba(255,190,90,.45), 0 10px 40px rgba(0,0,0,.6)" }}>
          نوبت توئه.
        </div>
        <div style={{ width: line, height: 3, background: GOLD, boxShadow: `0 0 16px ${GOLD}`, marginTop: -10 }} />
        <div style={{ marginTop: 44, width: 880, textAlign: "center", fontFamily: FONT_TEXT, fontSize: 54, lineHeight: 1.55, color: "rgba(255,255,255,0.92)", opacity: sub, transform: `translateY(${(1 - sub) * 16}px)`, textShadow: "0 3px 14px rgba(0,0,0,.7)" }}>
          اگه یه روز گفتی «دیگه بسمه»،
          <br />
          این ویدیو رو برای همون روز نگه دار.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const ReelBody: React.FC = () => {
  const { fps } = useVideoConfig();
  const clips = TIMELINE.clips;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {clips.map((c, i) => {
        const last = i === clips.length - 1;
        const dur = c.dur + (last ? 0.45 : 0);
        return (
          <Sequence key={c.key} from={Math.round(c.start * fps)} durationInFrames={Math.round(dur * fps)} layout="none">
            <ClipView id={c.id} ckey={c.key} dir={c.dir} kind={c.kind} fileIn={c.fileIn} start={c.start} dur={dur} />
          </Sequence>
        );
      })}
      <Sequence from={Math.round(END_START * fps)} durationInFrames={Math.round((REEL_SEC - END_START) * fps)} layout="none">
        <EndCard />
      </Sequence>
      <Grade />
      <GuardFrame />
      <Flashes />
      <SectionTag />
      <Captions />
      <Hero />
    </AbsoluteFill>
  );
};

export const Reel03: React.FC<{ times?: number[] }> = ({ times }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (times) {
    const target = Math.round(times[Math.min(frame, times.length - 1)] * fps);
    return (
      <Sequence from={frame - target} layout="none">
        <ReelBody />
      </Sequence>
    );
  }
  return <ReelBody />;
};
