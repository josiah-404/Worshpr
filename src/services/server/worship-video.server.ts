import type { Prisma } from '@/generated/prisma';
import { buildVideoBg } from '@/lib/constants';
import { edgeStoreBackend } from '@/lib/edgestore';
import { prisma } from '@/lib/prisma';
import type { CreateWorshipVideoInput } from '@/validations/worship-video.schema';
import type { WorshipVideo } from '@/types/worship-video.types';

const VIDEO_SELECT = { id: true, url: true, name: true, createdAt: true } as const;

function toWorshipVideo(v: { id: string; url: string; name: string; createdAt: Date }): WorshipVideo {
  return { ...v, createdAt: v.createdAt.toISOString() };
}

export async function listWorshipVideos(): Promise<WorshipVideo[]> {
  const videos = await prisma.worshipVideo.findMany({
    orderBy: { createdAt: 'desc' },
    select: VIDEO_SELECT,
  });
  return videos.map(toWorshipVideo);
}

/** Idempotent on URL — re-registering the same upload returns the existing row. */
export async function createWorshipVideo(
  input: CreateWorshipVideoInput,
  uploadedById: string,
): Promise<WorshipVideo> {
  const video = await prisma.worshipVideo.upsert({
    where: { url: input.url },
    create: { url: input.url, name: input.name, uploadedById },
    update: {},
    select: VIDEO_SELECT,
  });
  return toWorshipVideo(video);
}

export type DeleteWorshipVideoResult =
  | { status: 'deleted' }
  | { status: 'not_found' }
  | { status: 'in_use'; presentationTitles: string[] };

function songQueueUsesBg(songQueue: Prisma.JsonValue, bgId: string): boolean {
  if (!Array.isArray(songQueue)) return false;
  return songQueue.some(
    (item) => typeof item === 'object' && item !== null && !Array.isArray(item) && item.bgId === bgId,
  );
}

/** Titles of saved presentations whose main background or any set-list item uses the video. */
async function findPresentationsUsingVideo(url: string): Promise<string[]> {
  const bgId = buildVideoBg(url);
  const presentations = await prisma.presentation.findMany({
    select: { title: true, bgId: true, songQueue: true },
  });
  return presentations
    .filter((p) => p.bgId === bgId || songQueueUsesBg(p.songQueue, bgId))
    .map((p) => p.title);
}

/**
 * Deletes the video from the library AND from Edgestore storage — refused while any saved
 * presentation still uses it, since the file would then be gone from under it.
 * The storage file is deleted first so a storage failure leaves the row in place for a retry.
 */
export async function deleteWorshipVideo(id: string): Promise<DeleteWorshipVideoResult> {
  const video = await prisma.worshipVideo.findUnique({ where: { id }, select: { url: true } });
  if (!video) return { status: 'not_found' };

  const presentationTitles = await findPresentationsUsingVideo(video.url);
  if (presentationTitles.length > 0) return { status: 'in_use', presentationTitles };

  await edgeStoreBackend.videoBucket.deleteFile({ url: video.url });
  await prisma.worshipVideo.delete({ where: { id } });
  return { status: 'deleted' };
}
