import { TITLE_SLIDE_MARKER, buildImageSlide } from '@/lib/constants';

export interface SongResult {
  title: string;
  artist: string;
  album?: string;
  year?: string;
  /** Short AI-generated preview snippet shown in search results. */
  excerpt?: string;
  /**
   * Full fetched lyrics — populated after "Fetch lyrics" is called.
   * This is the only field used as the textarea body.
   */
  lyrics?: string;
  lyricsSource?: string;
  role?: string;
  /** True for single-slide section markers (Testimony, Word of God, etc.) */
  isSection?: boolean;
  /** True for Bible verses — skips the title slide, shows reference + numbered verses on one slide */
  isBibleVerse?: boolean;
  /** True for uploaded PDFs — each entry in `pages` becomes one full-screen image slide. */
  isDocument?: boolean;
  /** Image URLs of the rendered PDF pages, in order. Only set when `isDocument`. */
  pages?: string[];
  /** Background for this item's slides; falls back to the presentation background when unset. */
  bgId?: string;
}

export interface DisplaySlides {
  slides: string[];
  /** Parallel to `slides`: the set-list item's background override, or null to use the presentation's. */
  slideBgs: (string | null)[];
}

/**
 * Returns the lyrics body written into the textarea for this song.
 * Only `lyrics` (full, fetched) is used — never the short `excerpt`.
 * Sections have no body.
 */
export function buildSongBlock(song: SongResult): string {
  if (song.isSection) return '';
  return song.lyrics?.trim() ?? '';
}

/** Build the slides array that the presenter / preview / controller uses.
 *  Injects a §TITLE§ title slide before each song's lyric blocks using the
 *  queue metadata. Falls back to plain splitting when no queue is present. */
export function buildDisplaySlides(
  lyrics: string,
  queue: SongResult[],
): DisplaySlides {
  if (queue.length === 0) {
    const slides = lyrics
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);
    return { slides, slideBgs: slides.map(() => null) };
  }

  const songBodies = lyrics.split(/\n{3,}/);
  const slides: string[] = [];
  const slideBgs: (string | null)[] = [];
  let bodyIdx = 0;

  for (const song of queue) {
    // Every slide pushed for this item carries the item's background override
    const pushSlides = (...items: string[]) => {
      slides.push(...items);
      slideBgs.push(...items.map(() => song.bgId ?? null));
    };

    if (song.isSection) {
      // Section: single announcement slide — role line holds the label
      pushSlides(`${TITLE_SLIDE_MARKER}\n\n\n${song.title}`);
      continue;
    }

    if (song.isDocument) {
      // Uploaded PDF: one image slide per page, no title slide, no lyrics body slot
      const pages = song.pages ?? [];
      pages.forEach((url, i) =>
        pushSlides(buildImageSlide(url, `${song.title} · ${i + 1}/${pages.length}`)),
      );
      continue;
    }

    if (song.isBibleVerse) {
      // Bible verse: no title slide — body already contains reference + numbered verses
      if (song.lyrics?.trim()) {
        const body = (songBodies[bodyIdx] ?? '').trim();
        bodyIdx++;
        if (body) {
          const lyricSlides = body
            .split(/\n{2,}/)
            .map((b) => b.trim())
            .filter(Boolean);
          pushSlides(...lyricSlides);
        }
      }
      continue;
    }

    pushSlides(
      `${TITLE_SLIDE_MARKER}\n${song.title}\n${song.artist}\n${song.role ?? ''}`,
    );

    // Only consume a body slot when the song has stored lyrics.
    // Songs added without lyrics (title-only) don't occupy a slot so that
    // subsequent songs' lyrics stay correctly aligned.
    if (song.lyrics?.trim()) {
      const body = (songBodies[bodyIdx] ?? '').trim();
      bodyIdx++;

      if (body) {
        const lyricSlides = body
          .split(/\n{2,}/)
          .map((b) => b.trim())
          .filter(Boolean);
        pushSlides(...lyricSlides);
      }
    }
  }

  return { slides, slideBgs };
}

/* ── Phone remote (Supabase Realtime broadcast) ── */

export type RemoteNavAction =
  | { action: 'next' }
  | { action: 'prev' }
  | { action: 'goto'; index: number };

/** Snapshot of the live presentation sent from the controller to connected phone remotes. */
export interface RemoteState {
  title: string;
  current: number;
  total: number;
  slides: string[];
}
