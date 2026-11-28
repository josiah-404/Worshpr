'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/lib/constants';
import {
  createWorshipVideo,
  deleteWorshipVideo,
  getWorshipVideos,
} from '@/services/worship-video.service';
import type { CreateWorshipVideoInput } from '@/validations/worship-video.schema';
import type { WorshipVideo } from '@/types/worship-video.types';

export const useGetWorshipVideos = (enabled = true) =>
  useQuery<WorshipVideo[]>({
    queryKey: [QUERY_KEYS.WORSHIP_VIDEOS],
    queryFn: getWorshipVideos,
    enabled,
    staleTime: 5 * 60_000,
  });

export const useCreateWorshipVideo = () => {
  const queryClient = useQueryClient();
  return useMutation<WorshipVideo, Error, CreateWorshipVideoInput>({
    mutationFn: createWorshipVideo,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.WORSHIP_VIDEOS] }),
  });
};

export const useDeleteWorshipVideo = () => {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: deleteWorshipVideo,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.WORSHIP_VIDEOS] }),
  });
};
