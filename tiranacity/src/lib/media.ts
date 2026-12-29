import { getCollection, type CollectionEntry } from 'astro:content';

export type MediaItem = CollectionEntry<'media'>;

export type MediaSource =
	| { type: 'file'; src: string; mime: string }
	| { type: 'embed'; src: string }
	| { type: 'missing' };

export async function getMediaItems() {
	const items = await getCollection('media');
	return items.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function groupMediaByYear(items: MediaItem[]) {
	const years = new Map<number, MediaItem[]>();

	for (const item of items) {
		const year = item.data.date.getFullYear();
		const group = years.get(year) ?? [];
		group.push(item);
		years.set(year, group);
	}

	return [...years.entries()].map(([year, entries]) => ({ year, items: entries }));
}

function mimeFromPath(path: string) {
	return path.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4';
}

function youtubeId(url: URL) {
	if (url.hostname === 'youtu.be') {
		return url.pathname.split('/').filter(Boolean)[0];
	}

	if (url.hostname.endsWith('youtube.com') || url.hostname.endsWith('youtube-nocookie.com')) {
		if (url.pathname.startsWith('/embed/') || url.pathname.startsWith('/shorts/')) {
			return url.pathname.split('/').filter(Boolean)[1];
		}

		return url.searchParams.get('v') ?? undefined;
	}

	return undefined;
}

function vimeoId(url: URL) {
	if (!url.hostname.endsWith('vimeo.com')) return undefined;
	const parts = url.pathname.split('/').filter(Boolean);
	return parts.find((part) => /^\d+$/.test(part));
}

export function mediaSource(item: MediaItem): MediaSource {
	const file = item.data.videoFile?.trim();
	if (file) {
		return { type: 'file', src: file, mime: mimeFromPath(file) };
	}

	const rawUrl = item.data.videoUrl?.trim();
	if (!rawUrl) return { type: 'missing' };

	if (/\.(mp4|webm)(\?|$)/i.test(rawUrl) || rawUrl.startsWith('/videos/')) {
		return { type: 'file', src: rawUrl, mime: mimeFromPath(rawUrl) };
	}

	try {
		const url = new URL(rawUrl);
		const youtube = youtubeId(url);
		if (youtube) {
			return { type: 'embed', src: `https://www.youtube-nocookie.com/embed/${youtube}` };
		}

		const vimeo = vimeoId(url);
		if (vimeo) {
			return { type: 'embed', src: `https://player.vimeo.com/video/${vimeo}` };
		}
	} catch {
		return { type: 'missing' };
	}

	return { type: 'missing' };
}
