export type GalleryImage = {
  src: string;
  alt: string;
};

const studio = (filename: string): GalleryImage => ({
  src: `/photos/originals/homepage/${filename}`,
  alt: `The Reel Room studio - ${filename.replace(/^DSC|\.jpg$/g, '').replace(/-/g, ' ')}`,
});

const detail = (filename: string): GalleryImage => ({
  src: `/photos/gallery/studio-details/${filename}`,
  alt: 'Food, drink and styling details at The Reel Room studio',
});

/** Curated gallery - studio and detail photos interleaved for visual variety */
export const galleryImages: GalleryImage[] = [
  studio('DSC03125-Enhanced-NR.jpg'),
  detail('reel-room-hospitality-026.jpg'),
  studio('DSC03081-Enhanced-NR.jpg'),
  studio('DSC03217-Enhanced-NR.jpg'),
  detail('reel-room-hospitality-029.jpg'),
  studio('DSC03060-Enhanced-NR.jpg'),
  studio('DSC03101-Enhanced-NR.jpg'),
  detail('reel-room-hospitality-016.jpg'),
  studio('DSC03222-Enhanced-NR.jpg'),
  studio('DSC03106-Enhanced-NR.jpg'),
  detail('reel-room-hospitality-010.jpg'),
  studio('DSC03070-Enhanced-NR.jpg'),
  studio('DSC03138-Enhanced-NR.jpg'),
  detail('reel-room-hospitality-008.jpg'),
  studio('DSC03223-Enhanced-NR.jpg'),
  detail('reel-room-hospitality-013.jpg'),
  studio('DSC03078-Enhanced-NR.jpg'),
  studio('DSC03166-Enhanced-NR.jpg'),
  studio('DSC03110-Enhanced-NR.jpg'),
  detail('reel-room-hospitality-007.jpg'),
  studio('DSC03192-Enhanced-NR-Edit.jpg'),
  detail('reel-room-hospitality-006.jpg'),
  studio('DSC03092-Enhanced-NR.jpg'),
  studio('DSC03159-Enhanced-NR.jpg'),
  studio('DSC03061-Enhanced-NR.jpg'),
  studio('DSC03172-Enhanced-NR.jpg'),
  studio('DSC03086-Enhanced-NR.jpg'),
  studio('DSC03199-Enhanced-NR.jpg'),
  studio('DSC03063-Enhanced-NR.jpg'),
  studio('DSC03113-Enhanced-NR.jpg'),
  studio('DSC03095-Enhanced-NR.jpg'),
  studio('DSC03127-Enhanced-NR.jpg'),
  studio('DSC03167-Enhanced-NR.jpg'),
  studio('DSC03064-Enhanced-NR.jpg'),
  studio('DSC03131-Enhanced-NR.jpg'),
  studio('DSC03096-Enhanced-NR.jpg'),
  studio('DSC03073-Enhanced-NR.jpg'),
  studio('DSC03104-Enhanced-NR.jpg'),
  studio('DSC03088-Enhanced-NR.jpg'),
  studio('DSC03097-Enhanced-NR.jpg'),
  studio('DSC03066-Enhanced-NR.jpg'),
  studio('DSC03102-Enhanced-NR.jpg'),
  studio('DSC03099-Enhanced-NR.jpg'),
];
