import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createWorshipVideo, listWorshipVideos } from '@/services/server/worship-video.server';
import { createWorshipVideoSchema } from '@/validations/worship-video.schema';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const videos = await listWorshipVideos();
    return NextResponse.json({ data: videos }, { status: 200 });
  } catch (error) {
    console.error('[worship-videos GET]', error);
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const parsed = createWorshipVideoSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const video = await createWorshipVideo(parsed.data, session.user.id);
    return NextResponse.json({ data: video }, { status: 201 });
  } catch (error) {
    console.error('[worship-videos POST]', error);
    return NextResponse.json({ error: 'Failed to save video' }, { status: 500 });
  }
}
