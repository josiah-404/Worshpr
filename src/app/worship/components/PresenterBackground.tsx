'use client';

import { type FC, useEffect, useState } from 'react';
import { getBackgroundCls, parseVideoBg } from '@/lib/constants';
import { cn } from '@/lib/utils';

/** Fade to black before swapping the background… */
const DIP_OUT_MS = 350;
/** …then fade back in on the new one. */
const DIP_IN_MS = 600;

interface PresenterBackgroundProps {
  /** Built-in background id or "video:<url>" */
  bgId: string;
  className?: string;
}

/**
 * Projector background with a fade-through-black between backgrounds.
 *
 * Deliberately keeps at most ONE <video> element and reuses it across video backgrounds
 * (only its src changes). Crossfading two stacked videos made Chrome on Windows keep
 * painting the removed video after the fade, because of how it hands full-screen video to
 * hardware overlays, so the outgoing background "came back" a second after a switch.
 */
export const PresenterBackground: FC<PresenterBackgroundProps> = ({ bgId, className }) => {
  const [shownBgId, setShownBgId] = useState(bgId);
  const [isDipping, setIsDipping] = useState(false);

  useEffect(() => {
    if (bgId === shownBgId) return;
    setIsDipping(true);
    const t = setTimeout(() => {
      setShownBgId(bgId);
      setIsDipping(false);
    }, DIP_OUT_MS);
    return () => clearTimeout(t);
  }, [bgId, shownBgId]);

  const videoUrl = parseVideoBg(shownBgId);
  const dipDuration = isDipping ? DIP_OUT_MS : DIP_IN_MS;

  return (
    <div className={cn('absolute inset-0 overflow-hidden', className)}>
      <div className={cn('absolute inset-0', getBackgroundCls(shownBgId))} />
      {videoUrl && (
        // No key: the same element is reused when switching between videos
        <video
          src={videoUrl}
          className='absolute inset-0 h-full w-full object-cover pointer-events-none'
          autoPlay
          preload='auto'
          muted
          loop
          playsInline
          disablePictureInPicture
        />
      )}
      <div
        className={cn(
          'absolute inset-0 bg-black pointer-events-none transition-opacity ease-in-out',
          isDipping ? 'opacity-100' : 'opacity-0',
        )}
        style={{ transitionDuration: `${dipDuration}ms` }}
      />
    </div>
  );
};
