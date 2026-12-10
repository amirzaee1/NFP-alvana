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
import { CAPTIONS2, TIMELINE2, TRACK2 } from "./data2";

// Reel 02 — «بادیگاردِ تصویرت باش». Same talk footage, new lines.
// The «مشت بزنم» line is cut; in its place a gold guard-frame locks around the speaker.
export const REEL2_FPS = 30;
export const REEL2_SEC = 28;
export const REEL02_FRAMES = Math.round(REEL2_SEC * REEL2_FPS);
export const REEL02_LOOK = [0.5, 1.8, 3.3, 4.4, 5.2, 5.6, 6.3, 7.6, 9.6, 10.9, 12.2, 13.2, 14.8, 16.6, 18.6, 19.7, 20.3, 21.6, 22.9, 25.0, 27.4];

const GOLD = "#F4C86E";
const GOLD_HI = "#FFE2A3";
const BLACK_FONT = "VazirBlack2";

const blackHandle = delayRender("VazirBlack2");
new FontFace(BLACK_FONT, `url('${staticFile("fonts/Vazirmatn-Black.ttf")}') format('truetype')`)
  .load()
  .then((f) => {
    document.fonts.add(f);
    continueRender(blackHandle);
  })
  .catch(() => continueRender(blackHandle));

type ClipCfg = { z: number; punch?: { at: number; to: number }[]; ty?: number; fx?: number; fy?: number };
const CFG: Record<string, ClipCfg> = {
  d02: { z: 1.35 },
  d03: { z: 1.28 },
  d04: { z: 1.9, ty: 0.34 },
  aud: { z: 1.15, fx: 0.3, fy: 0.3, ty: 0.4 },
  note: { z: 1.35, fx: 0.55, fy: 0.9, ty: 0.6 },
  chest: { z: 1.22, fx: 0.34, fy: 0.2, ty: 0.3 },
  d06: { z: 1.14, ty: 0.32 },
  d07: { z: 1.12, ty: 0.32 },
  up: { z: 1.3, fx: 0.37, fy: 0.16, ty: 0.3 },
  d08: { z: 1.35, punch: [{ at: 19.61, to: 1.68 }] },
  d09: { z: 1.1, ty: 0.5 },
};

const LOCK = 5.14; // cut where the punch line was removed: the guard-frame locks
const GUARD_IN = 2.84; // «بادیگارد»
const HERO = { s: 19.45, e: 20.77 };
const DIP = { s: 20.77, e: 21.12 };
const SOFT_FLASH = [6.68, 10.38, 16.0];
const END_START = TIMELINE2.endStart;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const Shot: React.FC<{ id: string; kind: string; fileIn: number; start: number; dur: number }> = ({ id, kind, fileIn, start, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = start + frame / fps;
  const cfg = CFG[id];
  let fx = cfg.fx ?? 0.5;
  let fy = cfg.fy ?? 0.5;
  const tr = TRACK2[id];
  if (tr && cfg.fx === undefined) {
    const idx = clamp(Math.round(fileIn * fps) + frame, 0, tr.x.length - 1);
    fx = tr.x[idx];
    fy = tr.y[idx];
  }
  let z = cfg.z;
  for (const p of cfg.punch ?? []) {
    z *= interpolate(t, [p.at - 0.05, p.at + 0.18], [1, p.to / z], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  }
  const push = kind === "p" ? 0.12 : 0.04;
  z *= 1 + push * (frame / (dur * fps));
  z *= interpolate(frame, [0, 5], [1.035, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });

  const targetY = cfg.ty ?? 0.36;
  let tx = clamp(540 - z * fx * 1080, 1080 - z * 1080, 0);
  let ty = clamp(targetY * 1920 - z * fy * 1920, 1920 - z * 1920, 0);
  if (t >= HERO.s + 0.16 && t < HERO.s + 0.56) {
    const k = 1 - (t - HERO.s - 0.16) / 0.4;
    tx = clamp(tx + Math.sin(frame * 2.7) * 16 * k, 1080 - z * 1080, 0);
    ty = clamp(ty + Math.cos(frame * 3.1) * 12 * k, 1920 - z * 1920, 0);
  }
  const blur = kind === "p" && id !== "chest" ? interpolate(frame, [0, 8], [8, 0], { extrapolateRight: "clamp" }) : 0;
  const filter = `contrast(1.09) saturate(0.84) brightness(0.97) sepia(0.10)${blur ? ` blur(${blur}px)` : ""}`;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${z})`, filter }}>
        {kind === "p" ? (
          <Img src={staticFile(`reel02/${id}.jpg`)} style={{ width: 1080, height: 1920, objectFit: "cover" }} />
        ) : (
          <OffthreadVideo src={staticFile(`reel02/${id}.mp4`)} startFrom={Math.round(fileIn * fps)} muted style={{ width: 1080, height: 1920 }} />
        )}
      </div>
    </AbsoluteFill>
  );
};

const Grade: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,176,90,0.10) 0%, rgba(255,150,70,0.04) 45%, rgba(18,26,48,0.16) 100%)", mixBlendMode: "soft-light" }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 40%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.58) 100%)" }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 16%, rgba(0,0,0,0) 56%, rgba(0,0,0,0.62) 84%, rgba(0,0,0,0.78) 100%)" }} />
  </AbsoluteFill>
);

const Flashes: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pulse = (s: number, a: number, d = 0.3) => interpolate(t, [s - 0.03, s, s + d], [0, a, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  let white = Math.max(pulse(LOCK, 0.6, 0.35), pulse(HERO.s + 0.16, 0.4, 0.22));
  for (const s of SOFT_FLASH) white = Math.max(white, pulse(s, 0.32, 0.4));
  const black = Math.max(
    interpolate(t, [DIP.s - 0.12, DIP.s], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) *
      interpolate(t, [DIP.e, DIP.e + 0.55], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    interpolate(t, [REEL2_SEC - 0.45, REEL2_SEC], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
  );
  const dark = interpolate(t, [HERO.s, HERO.s + 0.15, HERO.e - 0.2, HERO.e], [0, 0.45, 0.45, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <>
      <AbsoluteFill style={{ background: "#000", opacity: Math.max(black, dark) }} />
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #fff6e0 0%, #ffd58a 60%, #e9a450 100%)", opacity: white, mixBlendMode: "screen" }} />
    </>
  );
};

// The guard-frame: gold corner brackets drawn on «بادیگارد», locking tight on the cut to «این تصویر مالِ منه».
const GuardFrame: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < GUARD_IN || t > 6.9) return null;
  const draw = interpolate(t, [GUARD_IN, GUARD_IN + 0.9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const lock = spring({ frame: frame - Math.round(LOCK * fps), fps, config: { damping: 9, stiffness: 190, mass: 0.6 } });
  const before = interpolate(t, [GUARD_IN, LOCK], [1.16, 1.08], { extrapolateRight: "clamp" });
  const s = t < LOCK ? before : interpolate(lock, [0, 1], [1.08, 1.0]);
  const glow = t < LOCK ? 0.35 : interpolate(t, [LOCK, LOCK + 0.25, LOCK + 1.4], [1, 0.75, 0.45], { extrapolateRight: "clamp" });
  const out = interpolate(t, [6.45, 6.85], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const L = 130 * draw;
  const W = 7;
  const box = { left: 150, top: 300, w: 780, h: 900 };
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
      <div
        style={{
          position: "absolute",
          left: box.left,
          top: box.top,
          width: box.w,
          height: box.h,
          transform: `scale(${s})`,
          filter: `drop-shadow(0 0 ${10 + 26 * glow}px rgba(255,196,100,${0.5 + 0.4 * glow}))`,
        }}
      >
        {[0, 1, 2, 3].map(corner)}
        {t >= LOCK ? (
          <div style={{ position: "absolute", inset: 0, border: `2px solid rgba(244,200,110,${0.32 * Math.min(1, lock * 1.4)})`, borderRadius: 6 }} />
        ) : null}
      </div>
    </AbsoluteFill>
  );
};


// Opening hook line (first ~2.7s), above the speaker.
const HookLine: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t > 2.75) return null;
  const a = interpolate(t, [0.05, 0.35], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const o = interpolate(t, [2.45, 2.75], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lw = interpolate(t, [0.25, 0.9], [0, 260], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: "absolute", top: 220, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", opacity: a * o, direction: "rtl" }}>
      <div style={{ fontFamily: BLACK_FONT, fontSize: 82, color: "#fff", transform: `translateY(${(1 - a) * 18}px)`, textShadow: "0 0 3px rgba(0,0,0,.9), 0 4px 22px rgba(0,0,0,.75)" }}>
        یه تصویر تو ذهنته؟
      </div>
      <div style={{ width: lw, height: 4, marginTop: 14, background: GOLD, boxShadow: `0 0 14px ${GOLD}`, borderRadius: 2 }} />
    </div>
  );
};

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t >= HERO.s - 0.08 && t < HERO.e) return null;
  const p = CAPTIONS2.find((c) => t >= c.s - 0.06 && t < c.hold);
  if (!p) return null;
  const out = interpolate(t, [p.hold - 0.12, p.hold], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 1250, left: 50, width: 980, display: "flex", flexWrap: "wrap", justifyContent: "center", direction: "rtl", columnGap: 22, rowGap: 4, opacity: out }}>
      {p.w.map((w, i) => {
        const a = interpolate(t, [w.s - 0.06, w.s + 0.1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const active = t >= w.s - 0.02 && t < w.e + 0.08;
        const color = active ? GOLD_HI : w.k ? GOLD : "#ffffff";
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
              transform: `translateY(${(1 - a) * 22}px) scale(${active ? 1.07 : 1})`,
              filter: `blur(${(1 - a) * 6}px)`,
              WebkitTextStroke: "1.5px rgba(0,0,0,0.35)",
              textShadow: active
                ? `0 0 3px rgba(0,0,0,0.9), 0 0 26px rgba(255,200,110,0.5), 0 4px 16px rgba(0,0,0,0.8)`
                : "0 0 3px rgba(0,0,0,0.9), 0 0 12px rgba(0,0,0,0.7), 0 4px 18px rgba(0,0,0,0.7)",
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
  const f = frame - Math.round((HERO.s + 0.16) * fps);
  const sp = spring({ frame: f, fps, config: { damping: 11, stiffness: 140, mass: 0.7 } });
  const second = spring({ frame: f - Math.round(0.3 * fps), fps, config: { damping: 12, stiffness: 160 } });
  const op = interpolate(t, [HERO.e - 0.15, HERO.e], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ alignItems: "center", opacity: op, direction: "rtl" }}>
      <div style={{ position: "absolute", top: 930, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <span style={{ fontFamily: FONT_NUM, fontSize: 270, lineHeight: 1.05, color: "#fff", transform: `scale(${interpolate(sp, [0, 1], [1.7, 1])})`, opacity: Math.min(1, Math.max(0, sp) * 1.6), textShadow: "0 10px 40px rgba(0,0,0,.6)" }}>
          بزن
        </span>
        <span style={{ fontFamily: FONT_NUM, fontSize: 190, lineHeight: 1.1, color: GOLD, transform: `scale(${interpolate(second, [0, 1], [1.7, 1])})`, opacity: Math.min(1, Math.max(0, second) * 1.6), textShadow: "0 0 50px rgba(255,190,90,.65), 0 10px 40px rgba(0,0,0,.6)" }}>
          به سیمِ آخر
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
  const sub = interpolate(t, [1.3, 1.9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const draw = interpolate(t, [0.5, 1.4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const L = 90 * draw;
  const br = (k: number) => {
    const right = k === 1 || k === 3;
    const bottom = k >= 2;
    return (
      <React.Fragment key={k}>
        <div style={{ position: "absolute", [right ? "right" : "left"]: 0, [bottom ? "bottom" : "top"]: 0, width: L, height: 5, background: GOLD }} />
        <div style={{ position: "absolute", [right ? "right" : "left"]: 0, [bottom ? "bottom" : "top"]: 0, width: 5, height: L, background: GOLD }} />
      </React.Fragment>
    );
  };
  return (
    <AbsoluteFill style={{ opacity: fadeIn, background: "#000" }}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <Img src={staticFile("reel02/end.jpg")} style={{ width: 1080, height: 1920, objectFit: "cover", objectPosition: "40% 30%", transform: `scale(${kb})`, filter: "blur(9px) brightness(0.42) saturate(0.8) sepia(0.15)" }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 60% at 50% 48%, rgba(255,180,90,0.10), rgba(0,0,0,0.55) 100%)" }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", direction: "rtl" }}>
        <div style={{ position: "relative", padding: "40px 70px 50px", opacity: big, transform: `translateY(${interpolate(big, [0, 1], [60, -30])}px) scale(${interpolate(big, [0, 1], [0.9, 1])})`, filter: "drop-shadow(0 0 16px rgba(255,196,100,.55))" }}>
          {[0, 1, 2, 3].map(br)}
          <div style={{ fontFamily: FONT_NUM, fontSize: 168, lineHeight: 1.18, color: GOLD, textAlign: "center", textShadow: "0 0 50px rgba(255,190,90,.4), 0 10px 40px rgba(0,0,0,.6)" }}>
            بادیگاردِ
            <br />
            تصویرت باش.
          </div>
        </div>
        <div style={{ marginTop: 46, width: 900, textAlign: "center", fontFamily: FONT_TEXT, fontSize: 54, lineHeight: 1.55, color: "rgba(255,255,255,0.92)", opacity: sub, transform: `translateY(${(1 - sub) * 16}px)`, textShadow: "0 3px 14px rgba(0,0,0,.7)" }}>
          تصویری که تو ذهنت دیدی، مالِ توئه.
          <br />
          نذار کسی ازت بگیرتش.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const ReelBody: React.FC = () => {
  const { fps } = useVideoConfig();
  const clips = TIMELINE2.clips;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {clips.map((c, i) => {
        const last = i === clips.length - 1;
        const dur = c.dur + (last ? 0.45 : 0);
        return (
          <Sequence key={c.id} from={Math.round(c.start * fps)} durationInFrames={Math.round(dur * fps)} layout="none">
            <Shot id={c.id} kind={c.kind} fileIn={c.fileIn} start={c.start} dur={dur} />
          </Sequence>
        );
      })}
      <Sequence from={Math.round(END_START * fps)} durationInFrames={Math.round((REEL2_SEC - END_START) * fps)} layout="none">
        <EndCard />
      </Sequence>
      <Grade />
      <GuardFrame />
      <Flashes />
      <HookLine />
      <Captions />
      <Hero />
    </AbsoluteFill>
  );
};

export const Reel02: React.FC<{ times?: number[] }> = ({ times }) => {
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
