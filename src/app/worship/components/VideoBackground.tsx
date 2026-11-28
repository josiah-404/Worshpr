'use client';

import { type FC } from 'react';
import { cn } from '@/lib/utils';

interface VideoBackgroundProps {
  url: string;
  /** Show a still first frame instead of playing — for thumbnails and editor previews */
  paused?: boolean;
  className?: string;
}

/** Muted, looping, full-bleed video used as a slide background. */
export const VideoBackground: FC<VideoBackgroundProps> = ({ url, paused = false, className }) => {
  // "#t=0.1" makes browsers paint a real frame instead of black when not autoplaying
  const src = paused ? `${url}#t=0.1` : url;

  return (
    <video
      key={src}
      src={src}
      className={cn('absolute inset-0 h-full w-full object-cover pointer-events-none', className)}
      autoPlay={!paused}
      preload={paused ? 'metadata' : 'auto'}
      muted
      loop
      playsInline
      disablePictureInPicture
    />
  );
};
