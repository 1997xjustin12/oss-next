/** A file in the backend's file store (/api/files), as the admin Media page uses it. */
export type MediaFile = {
  /** The backend's id: a UUID. */
  id: string;
  name: string;
  /**
   * Absolute URL of the file. For a public file, the CDN copy anyone can open.
   * For a private one (`public: false`), the backend's download URL, which
   * answers only with the file API key: use the admin download route instead.
   */
  url: string;
  /**
   * Served publicly (the CDN). The backend stores images public and PDFs
   * private (2026-11-30); only a public file can be shown on the storefront.
   */
  public: boolean;
  /** Bytes, when the backend says. */
  size: number | null;
  /** MIME type: the backend's, or guessed from the file name. */
  contentType: string;
  /** ISO date, when the backend says. */
  createdAt: string | null;
  width: number | null;
  height: number | null;
};

/**
 * A file picked for a setting (components/admin/MediaPicker.tsx): what a page
 * needs to render it without asking the backend again. Captured when picked,
 * so a later rename or delete on the backend does not change it.
 */
export type MediaRef = Pick<MediaFile, 'id' | 'name' | 'url' | 'contentType' | 'width' | 'height'>;

/** Which files a picker offers: the backend's `kind` filter. */
export type MediaKind = 'image' | 'document';

/** One page of the Media grid. */
export type MediaPage = {
  files: MediaFile[];
  /** The page shown, 1-based (clamped to the pages there are). */
  page: number;
  pages: number;
  total: number;
};
