'use client';

import { type FC, type MouseEvent } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useConfirm } from '@/hooks/useConfirm';
import { useDeleteWorshipVideo, useGetWorshipVideos } from '@/hooks/useWorshipVideos';
import { buildVideoBg, parseVideoBg } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { VideoBackground } from '@/app/worship/components/VideoBackground';
import type { WorshipVideo } from '@/types/worship-video.types';

interface VideoLibraryTilesProps {
  /** Currently selected bgId — highlights the matching video */
  selected: string;
  onSelect: (bgId: string) => void;
}

/** Picker tiles for every uploaded video in the shared library (plus the selected one if it isn't in it). */
export const VideoLibraryTiles: FC<VideoLibraryTilesProps> = ({ selected, onSelect }) => {
  const { data: videos, isLoading, isError } = useGetWorshipVideos();
  const { mutate: deleteVideo } = useDeleteWorshipVideo();
  const [confirmDelete, ConfirmDeleteDialog] = useConfirm({
    title: 'Delete this video?',
    description:
      'It will be removed from Your Videos and deleted from storage. This can’t be undone. Videos still used by a saved presentation can’t be deleted.',
    confirmLabel: 'Delete',
    variant: 'destructive',
  });

  const selectedUrl = parseVideoBg(selected);
  const library = videos ?? [];
  // A video saved on a presentation before the library existed still shows, so it reads as selected
  const showUnlistedSelected = !!selectedUrl && !isLoading && !library.some((v) => v.url === selectedUrl);

  const handleDelete = async (e: MouseEvent, video: WorshipVideo) => {
    e.stopPropagation();
    if (!(await confirmDelete())) return;
    deleteVideo(video.id, {
      onSuccess: () => toast.success('Video deleted'),
      onError: (err) => toast.error('Can’t delete video', { description: err.message }),
    });
  };

  return (
    <>
      {ConfirmDeleteDialog}
      {isError && (
        <p className='col-span-full text-xs text-destructive'>Couldn’t load Your Videos.</p>
      )}
      {showUnlistedSelected && selectedUrl && (
        <VideoTile url={selectedUrl} name='Current video' isSelected onClick={() => onSelect(selected)} />
      )}
      {library.map((video) => (
        <VideoTile
          key={video.id}
          url={video.url}
          name={video.name}
          isSelected={video.url === selectedUrl}
          onClick={() => onSelect(buildVideoBg(video.url))}
          onDelete={(e) => void handleDelete(e, video)}
        />
      ))}
    </>
  );
};

interface VideoTileProps {
  url: string;
  name: string;
  isSelected: boolean;
  onClick: () => void;
  onDelete?: (e: MouseEvent) => void;
}

const VideoTile: FC<VideoTileProps> = ({ url, name, isSelected, onClick, onDelete }) => (
  <div
    role='button'
    tabIndex={0}
    onClick={onClick}
    onKeyDown={(e) => e.key === 'Enter' && onClick()}
    className={cn(
      'group relative cursor-pointer rounded-lg overflow-hidden transition-all focus:outline-none',
      isSelected
        ? 'ring-2 ring-primary ring-offset-2 ring-offset-card'
        : 'opacity-75 hover:opacity-100 hover:ring-1 hover:ring-white/20',
    )}
  >
    <div className='relative w-full bg-black' style={{ aspectRatio: '16/9' }}>
      <VideoBackground url={url} paused />
      <span className='absolute bottom-1 left-1.5 rounded bg-black/60 px-1 text-[9px] font-semibold uppercase tracking-wide text-white'>
        Video
      </span>
    </div>
    <div className='px-2 py-1.5 bg-card/80 backdrop-blur-sm'>
      <p className='text-xs font-medium text-center truncate'>{name}</p>
    </div>
    {isSelected && (
      <div className='absolute top-1.5 right-1.5 h-4 w-4 rounded-full bg-primary flex items-center justify-center'>
        <Check className='h-2.5 w-2.5 text-white' />
      </div>
    )}
    {onDelete && (
      <button
        type='button'
        onClick={onDelete}
        aria-label={`Delete ${name}`}
        className='absolute top-1.5 left-1.5 rounded-md bg-black/60 p-1 text-white/80 opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus:opacity-100'
      >
        <Trash2 className='h-3 w-3' />
      </button>
    )}
  </div>
);
