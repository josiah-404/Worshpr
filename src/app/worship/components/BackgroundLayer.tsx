'use client';

import { type CSSProperties, type FC } from 'react';
import { getBackgroundCls, parseVideoBg } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { VideoBackground } from '@/app/worship/components/VideoBackground';

interface BackgroundLayerProps {
  /** Built-in background id or "video:<url>" */
  bgId: string;
  /** Freeze animations / show a still video frame */
  paused?: boolean;
  /** Classes for the outer wrapper (positioning, z-index, fade animation) */
  className?: string;
  /** Classes for the inner background element (e.g. rounded corners) */
  innerClassName?: string;
  /** Inline style for the inner element — used by previews to render at 1920×1080 and scale down */
  innerStyle?: CSSProperties;
}

/**
 * One full-bleed slide background. The wrapper is separate from the element that carries
 * the background class because those classes own the `animation` property — a fade on the
 * same element would replace them.
 */
export const BackgroundLayer: FC<BackgroundLayerProps> = ({
  bgId,
  paused = false,
  className,
  innerClassName,
  innerStyle,
}) => {
  const videoUrl = parseVideoBg(bgId);

  return (
    <div className={cn('absolute inset-0 overflow-hidden', className)}>
      <div
        className={cn(
          'absolute inset-0',
          getBackgroundCls(bgId),
          paused && 'animations-paused',
          innerClassName,
        )}
        style={innerStyle}
      />
      {videoUrl && <VideoBackground url={videoUrl} paused={paused} />}
    </div>
  );
};
