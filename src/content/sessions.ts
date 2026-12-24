import type { GalleryPhoto } from "./types";

/** One photoshoot: Category → Session → ordered images. */
export type Session = {
  id: string;
  category: string;
  /** Other categories this shoot is also shown in (Studio → shoot → "Also show in"). */
  alsoIn?: string[];
  /** Original Wfolio album name */
  album: string;
  title: string;
  cover: GalleryPhoto;
  images: GalleryPhoto[];
  count: number;
  /** Where and when (set in the studio). */
  location?: string | null;
  year?: number | null;
};
