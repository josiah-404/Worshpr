import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth';
import { deleteWorshipVideo } from '@/services/server/worship-video.server';

const paramsSchema = z.object({ id: z.string().min(1) });
const MAX_TITLES_IN_MESSAGE = 3;

function inUseMessage(titles: string[]): string {
  const shown = titles.slice(0, MAX_TITLES_IN_MESSAGE).map((t) => `“${t}”`).join(', ');
  const extra = titles.length > MAX_TITLES_IN_MESSAGE ? ` and ${titles.length - MAX_TITLES_IN_MESSAGE} more` : '';
  const noun = titles.length === 1 ? 'presentation' : 'presentations';
  return `Still used by ${titles.length} ${noun}: ${shown}${extra}. Change their background first.`;
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const parsed = paramsSchema.safeParse(params);
    if (!parsed.success) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

    const result = await deleteWorshipVideo(parsed.data.id);
    if (result.status === 'not_found') {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    if (result.status === 'in_use') {
      return NextResponse.json({ error: inUseMessage(result.presentationTitles) }, { status: 409 });
    }

    return NextResponse.json({ data: { id: parsed.data.id } }, { status: 200 });
  } catch (error) {
    console.error('[worship-videos DELETE]', error);
    return NextResponse.json({ error: 'Failed to delete video from storage' }, { status: 500 });
  }
}
