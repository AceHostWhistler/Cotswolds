export const PHOTO_WIDTHS = [800, 1280, 1920] as const;

export type PhotoWidth = (typeof PHOTO_WIDTHS)[number];

export function photoBaseNameFromPath(photoPath: string): string {
  const withoutQuery = photoPath.split('?')[0].split('#')[0];
  const filename = withoutQuery.split('/').pop() || withoutQuery;
  return filename.replace(/\.(jpe?g|png|webp)$/i, '');
}

export function isLocalHomepagePhoto(photoPath: string): boolean {
  return (
    photoPath.includes('/photos/homepage-originals/') ||
    photoPath.includes('/photos/originals/homepage/') ||
    photoPath.includes('/photos/gallery/')
  );
}

export function optimizedPhotoSrc(baseName: string, width: PhotoWidth = 1280): string {
  return `/photos/optimized/${baseName}-${width}.jpg`;
}

export function responsivePhotoSources(baseName: string) {
  return {
    mobile: optimizedPhotoSrc(baseName, 800),
    tablet: optimizedPhotoSrc(baseName, 1280),
    desktop: optimizedPhotoSrc(baseName, 1920),
    fallback: optimizedPhotoSrc(baseName, 1280),
  };
}

/** Cover photos also have 2560 and 3200 versions, for large and Retina screens. */
export const HERO_WIDTHS = [800, 1280, 1920, 2560, 3200] as const;

export function heroSrcSet(baseName: string): string {
  return HERO_WIDTHS.map((w) => `/photos/optimized/${baseName}-${w}.jpg ${w}w`).join(', ');
}

// Phones show a wide photo cropped into a tall band, so they need about twice the screen width.
export const DEFAULT_HERO_SIZES = '(max-width: 799px) 200vw, 100vw';

export const DEFAULT_CONTENT_SIZES =
  '(max-width: 768px) 100vw, (max-width: 1280px) 768px, 1280px';

export const DEFAULT_GALLERY_SIZES =
  '(max-width: 768px) 50vw, 33vw';
