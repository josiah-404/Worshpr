"use client";

import { useState, useEffect, useRef } from "react";
import { Maximize2 } from "lucide-react";
import { FONTS, SPEEDS, parseImageSlide, parseTitleSlide } from '@/lib/constants';
import { BackgroundLayer } from '@/app/worship/components/BackgroundLayer';

/** Matches the .tr-bg-in animation in globals.css (plus a little slack). */
const BG_FADE_MS = 1000;

interface BgLayer {
  id: string;
  key: number;
}

const TR_CLASSES: Record<string, string> = {
  fade: "tr-fade",
  up:   "tr-up",
  zoom: "tr-zoom",
  blur: "tr-blur",
};

const FONT_FAMILIES: Record<string, string> = Object.fromEntries(
  FONTS.map((f) => [f.id, f.family])
);

const SIZE_STYLES: Record<string, string> = {
  sm: "clamp(1.4rem, 2.8vw, 2.4rem)",
  md: "clamp(1.8rem, 4vw,  3.5rem)",
  lg: "clamp(2.4rem, 5vw,  4.8rem)",
  xl: "clamp(3rem,   6.5vw, 6rem)",
  "2xl": "clamp(3.6rem, 6.7vw,  8rem)",
  "3xl": "clamp(4.2rem, 8.3vw,  10rem)",
  "4xl": "clamp(5rem,   10.4vw, 12.5rem)",
};

const NEXT_KEYS = new Set(["ArrowRight", "ArrowDown", "PageDown", " "]);
const PREV_KEYS = new Set(["ArrowLeft", "ArrowUp", "PageUp"]);

export default function WorshipPresentPage() {
  const [slide, setSlide]          = useState("");
  const [bgId, setBgId]            = useState("deep-space");
  const [transitionId, setTransId] = useState("fade");
  const [fontId, setFontId]        = useState("inter");
  const [sizeId, setSizeId]        = useState("md");
  const [transSpeed, setTransSpeed] = useState("normal");
  const [animSpeed, setAnimSpeed]   = useState("normal");
  const [slideKey, setSlideKey]    = useState(0);
  const [needsFullscreen, setNeedsFullscreen] = useState(false);
  const [bgLayers, setBgLayers]    = useState<BgLayer[]>([{ id: "deep-space", key: 0 }]);
  const bgRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const bgLayerKeyRef = useRef(0);

  /* Background crossfade — the new background fades in on top of the old one, then the old
     layer is dropped. Old layers stay mounted (same key) during the fade so a video keeps
     playing instead of restarting. */
  useEffect(() => {
    setBgLayers((prev) => {
      if (prev[prev.length - 1]?.id === bgId) return prev;
      bgLayerKeyRef.current += 1;
      return [...prev, { id: bgId, key: bgLayerKeyRef.current }];
    });
    const t = setTimeout(() => setBgLayers((prev) => prev.slice(-1)), BG_FADE_MS);
    return () => clearTimeout(t);
  }, [bgId]);

  /* BroadcastChannel */
  useEffect(() => {
    const channel = new BroadcastChannel("worship-presenter");
    channelRef.current = channel;

    channel.onmessage = (e) => {
      if (e.data?.type === "CLOSE") {
        document.exitFullscreen().catch(() => {}).finally(() => window.close());
        return;
      }
      if (e.data?.type === "PING") {
        channel.postMessage({ type: "PRESENTER_HEARTBEAT" });
        return;
      }
      if (e.data?.type === "UPDATE") {
        if (typeof e.data.slide       === "string") { setSlide(e.data.slide); setSlideKey((k) => k + 1); }
        if (typeof e.data.bg          === "string") setBgId(e.data.bg);
        if (typeof e.data.transition  === "string") setTransId(e.data.transition);
        if (typeof e.data.font        === "string") setFontId(e.data.font);
        if (typeof e.data.size        === "string") setSizeId(e.data.size);
        if (typeof e.data.transSpeed  === "string") setTransSpeed(e.data.transSpeed);
        if (typeof e.data.animSpeed   === "string") setAnimSpeed(e.data.animSpeed);
      }
    };

    channel.postMessage({ type: "REQUEST_STATE" });
    // Announce presence immediately and every 5s so other tabs can detect this presenter
    channel.postMessage({ type: "PRESENTER_HEARTBEAT" });
    const heartbeat = setInterval(() => channel.postMessage({ type: "PRESENTER_HEARTBEAT" }), 5_000);

    return () => {
      clearInterval(heartbeat);
      channel.postMessage({ type: "PRESENTER_CLOSED" });
      channelRef.current = null;
      channel.close();
    };
  }, []);

  /* Navigation from the projector window itself — the controller tab owns slide state,
     so we just ask it to move. Left click = previous, right click = next; keys match
     the controller (and most USB presentation clickers, which send PageUp/PageDown). */
  useEffect(() => {
    const nav = (dir: "next" | "prev") => channelRef.current?.postMessage({ type: "NAV", dir });

    const handleClick = (e: MouseEvent) => {
      if (e.button === 0) nav("prev");
    };
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      nav("next");
    };
    const handleKey = (e: KeyboardEvent) => {
      if (NEXT_KEYS.has(e.key)) {
        e.preventDefault();
        nav("next");
      } else if (PREV_KEYS.has(e.key)) {
        e.preventDefault();
        nav("prev");
      }
    };

    window.addEventListener("click", handleClick);
    window.addEventListener("contextmenu", handleContextMenu);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("click", handleClick);
      window.removeEventListener("contextmenu", handleContextMenu);
      window.removeEventListener("keydown", handleKey);
    };
  }, []);

  /* Auto-fullscreen — browsers allow this for popups opened from a user click */
  useEffect(() => {
    const tryFullscreen = () => {
      document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {
        setNeedsFullscreen(true);
      });
    };
    // Short delay lets the page paint first
    const t = setTimeout(tryFullscreen, 200);
    return () => clearTimeout(t);
  }, []);

  /* Apply animation playback rate to background element */
  useEffect(() => {
    const el = bgRef.current;
    if (!el) return;
    const rate = SPEEDS.find((s) => s.id === animSpeed)?.animRate ?? 1;
    // Short delay so the new bg class has been applied and animations exist
    const t = setTimeout(() => {
      el.getAnimations({ subtree: true }).forEach((a) => {
        if (a instanceof CSSAnimation && !a.animationName.startsWith("tr-")) {
          a.playbackRate = rate;
        }
      });
    }, 50);
    return () => clearTimeout(t);
  }, [animSpeed, bgId]);

  const trDur = SPEEDS.find((s) => s.id === transSpeed)?.ms ?? 600;
  const trCls = TR_CLASSES[transitionId] ?? "tr-fade";
  const fontFamily = FONT_FAMILIES[fontId] ?? FONT_FAMILIES.inter;
  const fontSize   = SIZE_STYLES[sizeId]   ?? SIZE_STYLES.md;
  const titleParts = parseTitleSlide(slide);
  const imageSlide = parseImageSlide(slide);

  return (
    <div
      ref={bgRef}
      className="fixed inset-0 overflow-hidden flex items-center justify-center bg-black"
      style={{
        cursor: "none",
        ["--tr-dur" as string]: `${trDur}ms`,
        contain: "strict",
        isolation: "isolate",
      }}
    >
      {/* Backgrounds — -z-10 keeps them under the text (parent is isolated); later layers sit on top */}
      {bgLayers.map((layer, i) => (
        <BackgroundLayer
          key={layer.key}
          bgId={layer.id}
          className={i > 0 ? "-z-10 tr-bg-in" : "-z-10"}
        />
      ))}

      {/* Slide content */}
      {imageSlide ? (
        /* PDF page — black letterbox so it reads like a normal slideshow */
        <div key={slideKey} className={`absolute inset-0 bg-black ${trCls}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- full-res projector image, no optimisation wanted */}
          <img src={imageSlide.url} alt={imageSlide.label} className="h-full w-full object-contain" draggable={false} />
        </div>
      ) : titleParts ? (
        titleParts.isSection ? (
          /* Section slide — label shown large and centred */
          <p
            key={slideKey}
            className={`text-white font-bold uppercase tracking-widest text-center drop-shadow-2xl px-16 ${trCls}`}
            style={{
              fontFamily,
              fontSize: `calc(${fontSize} * 0.7)`,
              textShadow: "0 2px 24px rgba(0,0,0,0.85)",
              letterSpacing: "0.15em",
            }}
          >
            {titleParts.role}
          </p>
        ) : (
        <div
          key={slideKey}
          className={`flex flex-col items-center gap-3 text-center px-16 ${trCls}`}
        >
          {titleParts.role && (
            <p
              className="text-white/50 font-medium uppercase tracking-widest drop-shadow-lg"
              style={{
                fontFamily,
                fontSize: `calc(${fontSize} * 0.35)`,
                textShadow: "0 2px 12px rgba(0,0,0,0.7)",
                letterSpacing: "0.2em",
              }}
            >
              {titleParts.role}
            </p>
          )}
          <p
            className="text-white font-bold leading-tight drop-shadow-2xl"
            style={{ fontFamily, fontSize, textShadow: "0 2px 24px rgba(0,0,0,0.85)" }}
          >
            {titleParts.title}
          </p>
          <p
            className="text-white/65 font-medium leading-tight drop-shadow-xl"
            style={{
              fontFamily,
              fontSize: `calc(${fontSize} * 0.5)`,
              textShadow: "0 2px 16px rgba(0,0,0,0.75)",
            }}
          >
            {titleParts.artist}
          </p>
        </div>
        )
      ) : slide ? (
        <p
          key={slideKey}
          className={`text-white text-center font-bold leading-tight drop-shadow-2xl whitespace-pre-line px-16 ${trCls}`}
          style={{ fontFamily, fontSize, textShadow: "0 2px 24px rgba(0,0,0,0.85)" }}
        >
          {slide}
        </p>
      ) : (
        <p
          className="text-white/20 text-center select-none"
          style={{ fontSize: "clamp(1rem, 2vw, 1.5rem)" }}
        >
          Waiting for slide...
        </p>
      )}

      {/* Fullscreen prompt — shown only if auto-fullscreen was blocked */}
      {needsFullscreen && (
        <button
          onClick={(e) => {
            e.stopPropagation(); // don't also count as a "previous slide" click
            document.documentElement.requestFullscreen({ navigationUI: "hide" })
              .then(() => setNeedsFullscreen(false))
              .catch(() => {});
          }}
          style={{ cursor: "default" }}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 px-4 py-2 text-sm text-white/70 hover:bg-white/20 hover:text-white transition-all"
        >
          <Maximize2 className="h-4 w-4" />
          Click to enter fullscreen
        </button>
      )}
    </div>
  );
}
