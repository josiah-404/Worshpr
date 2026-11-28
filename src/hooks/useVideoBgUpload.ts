'use client';

import { useState } from 'react';
import { useEdgeStore } from '@/lib/edgestore-client';
import { MAX_VIDEO_BG_SIZE_BYTES, VIDEO_BG_ACCEPT } from '@/lib/constants';

/** Uploads an MP4/WebM to the Edgestore video bucket and resolves with its URL. */
export function useVideoBgUpload() {
  const { edgestore } = useEdgeStore();
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const uploadVideo = async (file: File): Promise<string> => {
    if (!VIDEO_BG_ACCEPT.includes(file.type)) {
      throw new Error('Please choose an MP4 or WebM video.');
    }
    if (file.size > MAX_VIDEO_BG_SIZE_BYTES) {
      throw new Error('Video is larger than 100 MB. Try a shorter or more compressed loop.');
    }

    setIsUploading(true);
    setProgress(0);
    try {
      const res = await edgestore.videoBucket.upload({
        file,
        onProgressChange: (p) => setProgress(p),
      });
      return res.url;
    } finally {
      setIsUploading(false);
      setProgress(0);
    }
  };

  return { uploadVideo, isUploading, progress };
}
