import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';

export type GalleryAlbum = CollectionEntry<'gallery'>;

export type GalleryPhoto = {
	image: ImageMetadata;
	label?: string;
};

export async function getGalleryAlbums() {
	const albums = await getCollection('gallery');
	return albums.sort((a, b) => {
		if (b.data.year !== a.data.year) return b.data.year - a.data.year;
		return a.data.title.localeCompare(b.data.title);
	});
}

export function groupAlbumsByYear(albums: GalleryAlbum[]) {
	const years = new Map<number, GalleryAlbum[]>();

	for (const album of albums) {
		const group = years.get(album.data.year) ?? [];
		group.push(album);
		years.set(album.data.year, group);
	}

	return [...years.entries()].map(([year, items]) => ({ year, albums: items }));
}

export function albumPhotos(album: GalleryAlbum): GalleryPhoto[] {
	const captions = new Map(
		album.data.captions.map((caption) => [caption.image.src, caption.label?.trim() || undefined]),
	);
	const seen = new Set<string>();
	const photos: GalleryPhoto[] = [];

	for (const image of album.data.photos) {
		if (seen.has(image.src)) continue;
		seen.add(image.src);
		photos.push({ image, label: captions.get(image.src) });
	}

	for (const caption of album.data.captions) {
		if (seen.has(caption.image.src)) continue;
		seen.add(caption.image.src);
		photos.push({ image: caption.image, label: caption.label?.trim() || undefined });
	}

	return photos;
}

export function albumCover(album: GalleryAlbum) {
	return album.data.cover ?? albumPhotos(album)[0]?.image;
}

export function albumCoverAlt(album: GalleryAlbum) {
	if (album.data.cover) {
		const match = albumPhotos(album).find((photo) => photo.image.src === album.data.cover?.src);
		return match?.label ?? album.data.title;
	}

	return albumPhotos(album)[0]?.label ?? album.data.title;
}
