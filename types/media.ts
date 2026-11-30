/** A file in the backend's file store (/api/files), as the admin Media page uses it. */
export type MediaFile = {
  /** The backend's id: a UUID. */
  id: string;
  name: string;
  /** Absolute public URL of the file itself. */
  url: string;
  /** Bytes, when the backend says. */
  size: number | null;
  /** MIME type: the backend's, or guessed from the file name. */
  contentType: string;
  /** ISO date, when the backend says. */
  createdAt: string | null;
  width: number | null;
  height: number | null;
};

/** One page of the Media grid. */
export type MediaPage = {
  files: MediaFile[];
  /** The page shown, 1-based (clamped to the pages there are). */
  page: number;
  pages: number;
  total: number;
};
