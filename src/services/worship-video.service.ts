import { api } from '@/lib/axios';
import type { CreateWorshipVideoInput } from '@/validations/worship-video.schema';
import type { WorshipVideo } from '@/types/worship-video.types';

export const getWorshipVideos = async (): Promise<WorshipVideo[]> => {
  const { data } = await api.get<{ data: WorshipVideo[] }>('/worship-videos');
  return data.data;
};

export const createWorshipVideo = async (input: CreateWorshipVideoInput): Promise<WorshipVideo> => {
  const { data } = await api.post<{ data: WorshipVideo }>('/worship-videos', input);
  return data.data;
};

export const deleteWorshipVideo = async (id: string): Promise<void> => {
  await api.delete(`/worship-videos/${id}`);
};
