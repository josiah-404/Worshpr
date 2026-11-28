"use client";

import { useRef, useEffect, useState } from "react";
import { isTitleSlide, parseImageSlide, parseTitleSlide } from "@/lib/constants";
import { BackgroundLayer } from "@/app/worship/components/BackgroundLayer";

interface SlidePreviewProps {
  slide:       string;
  /** Built-in background id or "video:<url>" */
  bgId:        string;
  /** Extra classes for the background element (e.g. rounded corners) */
  bgClassName?: string;
  fontFamily:  string;
  /** Base font size in px at 1920px presenter resolution — scaled to container size automatically */
  fontSize:    number;
  ringClass?:  string;
  emptyText?:  string;
  /** Freeze background animations — use in editor thumbnails to reduce GPU load */
  paused?:     boolean;
}

export function SlidePreview({
  slide, bgId, bgClassName, fontFamily, fontSize,
  ringClass = "",
  emptyText = "No slide selected",
  paused = false,
}: SlidePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.1667); // default ~320/1920

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setScale(entry.contentRect.width / 1920);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const titleParts = parseTitleSlide(slide);
  const imageSlide = parseImageSlide(slide);

  return (
    <div
      ref={containerRef}
      className={`relative w-full rounded-xl overflow-hidden ${ringClass}`}
      style={{ aspectRatio: "16/9" }}
    >
      {/* Background rendered at full presenter size then scaled down — preserves blur fidelity */}
      <BackgroundLayer
        bgId={bgId}
        paused={paused}
        innerClassName={bgClassName}
        innerStyle={{
          width: "1920px",
          height: "1080px",
          top: "50%",
          left: "50%",
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: "center",
        }}
      />

      {/* PDF page */}
      {imageSlide && (
        <div className="absolute inset-0 bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element -- same full-res URL as the projector, so it's cached for it */}
          <img src={imageSlide.url} alt={imageSlide.label} className="h-full w-full object-contain" draggable={false} />
        </div>
      )}

      {/* Text layer */}
      <div className="absolute inset-0 flex items-center justify-center px-10">
        {titleParts ? (
          titleParts.isSection ? (
            /* Section slide — label shown large and centred */
            <p
              className="text-white font-bold uppercase tracking-widest text-center drop-shadow-2xl"
              style={{
                fontFamily,
                fontSize: Math.max(6, Math.round(fontSize * scale * 0.7)),
                textShadow: "0 2px 20px rgba(0,0,0,0.85)",
                letterSpacing: "0.15em",
              }}
            >
              {titleParts.role}
            </p>
          ) : (
          <div className="flex flex-col items-center gap-1 text-center">
            {titleParts.role && (
              <p
                className="text-white/50 font-medium uppercase tracking-widest drop-shadow-lg"
                style={{
                  fontFamily,
                  fontSize: Math.max(4, Math.round(fontSize * scale * 0.35)),
                  textShadow: "0 1px 8px rgba(0,0,0,0.7)",
                  letterSpacing: "0.2em",
                }}
              >
                {titleParts.role}
              </p>
            )}
            <p
              className="text-white font-bold leading-tight drop-shadow-2xl"
              style={{
                fontFamily,
                fontSize: Math.max(7, Math.round(fontSize * scale)),
                textShadow: "0 2px 20px rgba(0,0,0,0.85)",
              }}
            >
              {titleParts.title}
            </p>
            <p
              className="text-white/70 font-medium leading-tight drop-shadow-xl"
              style={{
                fontFamily,
                fontSize: Math.max(5, Math.round(fontSize * scale * 0.5)),
                textShadow: "0 2px 12px rgba(0,0,0,0.7)",
              }}
            >
              {titleParts.artist}
            </p>
          </div>
          )
        ) : imageSlide ? null : slide && !isTitleSlide(slide) ? (
          <p
            className="text-white text-center font-bold leading-tight drop-shadow-2xl whitespace-pre-line"
            style={{
              fontFamily,
              fontSize: Math.max(7, Math.round(fontSize * scale)),
              textShadow: "0 2px 20px rgba(0,0,0,0.85)",
            }}
          >
            {slide}
          </p>
        ) : (
          <p className="text-white/25 text-sm">{emptyText}</p>
        )}
      </div>
    </div>
  );
}
