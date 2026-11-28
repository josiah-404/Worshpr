import { initEdgeStore } from '@edgestore/server';
import { createEdgeStoreNextHandler } from '@edgestore/server/adapters/next/app';
import { initEdgeStoreClient } from '@edgestore/server/core';

const es = initEdgeStore.create();

/**
 * EdgeStore router — add bucket definitions here as the app grows.
 * Example: publicFiles for general uploads, profileImages for avatars, etc.
 */
export const edgeStoreRouter = es.router({
  /** General file uploads (File Bucket) */
  fileBucket: es.fileBucket(),
  /** Image uploads (Img Bucket) — imageBucket already restricts to image types */
  imgBucket: es.imageBucket(),
  /** Looping worship background videos — keep in sync with VIDEO_BG_ACCEPT / MAX_VIDEO_BG_SIZE_BYTES */
  videoBucket: es.fileBucket({
    accept: ['video/mp4', 'video/webm'],
    maxSize: 100 * 1024 * 1024,
  }),
});

/** Server-side Edgestore client — for deleting files from API routes / server services. */
export const edgeStoreBackend = initEdgeStoreClient({ router: edgeStoreRouter });

export const handler = createEdgeStoreNextHandler({
  router: edgeStoreRouter,
});

export type EdgeStoreRouter = typeof edgeStoreRouter;
