'use client';

import { type FC } from 'react';
import { ImageIcon } from 'lucide-react';
import { getBackgroundLabel } from '@/lib/constants';
import { BackgroundLayer } from '@/app/worship/components/BackgroundLayer';

interface SongBgButtonProps {
  /** The item's own background, if it has one */
  bgId?: string;
  onClick: () => void;
}

/** Set-list row control: a mini swatch of the item's background, or a muted icon when it uses the default. */
export const SongBgButton: FC<SongBgButtonProps> = ({ bgId, onClick }) => {
  const title = bgId
    ? `Background: ${getBackgroundLabel(bgId)} — click to change`
    : 'Background: same as presentation — click to set one for this item';

  return (
    <button
      type='button'
      onClick={onClick}
      title={title}
      aria-label={title}
      className='relative h-4 w-6 shrink-0 overflow-hidden rounded-sm border border-border/60 text-muted-foreground/50 hover:border-primary hover:text-foreground transition-colors'
    >
      {bgId ? (
        <BackgroundLayer bgId={bgId} paused />
      ) : (
        <ImageIcon className='absolute inset-0 m-auto h-3 w-3' />
      )}
    </button>
  );
};
