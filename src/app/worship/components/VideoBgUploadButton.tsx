'use client';

import { type ChangeEvent, type FC, useRef } from 'react';
import { Loader2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useVideoBgUpload } from '@/hooks/useVideoBgUpload';
import { useCreateWorshipVideo } from '@/hooks/useWorshipVideos';
import { VIDEO_BG_ACCEPT, buildVideoBg } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface VideoBgUploadButtonProps {
  /** Called with the new bgId ("video:<url>") once the upload finishes */
  onUploaded: (bgId: string) => void;
  /** "link" = small text button for section headers; "tile" = 16:9 tile for background grids */
  variant?: 'link' | 'tile';
  className?: string;
}

export const VideoBgUploadButton: FC<VideoBgUploadButtonProps> = ({
  onUploaded,
  variant = 'link',
  className,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const { uploadVideo, isUploading, progress } = useVideoBgUpload();
  const { mutateAsync: saveToLibrary } = useCreateWorshipVideo();

  const label = isUploading ? `Uploading ${Math.round(progress)}%` : 'Upload MP4';
  const Icon = isUploading ? Loader2 : Upload;

  const handleClick = () => inputRef.current?.click();

  const handleChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    let url: string;
    try {
      url = await uploadVideo(file);
    } catch (err) {
      toast.error('Upload failed', {
        description: err instanceof Error ? err.message : 'Unexpected error.',
      });
      return;
    }

    onUploaded(buildVideoBg(url));

    // Record it in the shared library so it stays pickable after switching backgrounds
    try {
      await saveToLibrary({ url, name: file.name.replace(/\.[^.]+$/, '') || 'Video' });
      toast.success('Video background set', { description: 'Saved to Your Videos.' });
    } catch (err) {
      toast.warning('Video set, but not saved to Your Videos', {
        description: err instanceof Error ? err.message : 'Unexpected error.',
      });
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type='file'
        accept={VIDEO_BG_ACCEPT.join(',')}
        className='hidden'
        onChange={handleChange}
      />
      <button
        type='button'
        onClick={handleClick}
        disabled={isUploading}
        className={cn(
          variant === 'tile'
            ? 'flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border text-xs text-muted-foreground hover:border-primary hover:text-primary transition-colors disabled:opacity-60'
            : 'flex items-center gap-0.5 text-[10px] text-primary hover:text-primary/80 transition-colors disabled:opacity-60',
          className,
        )}
      >
        <Icon className={cn(variant === 'tile' ? 'h-5 w-5' : 'h-2.5 w-2.5', isUploading && 'animate-spin')} />
        {label}
      </button>
    </>
  );
};
