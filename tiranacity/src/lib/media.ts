import { getCollection, type CollectionEntry } from 'astro:content';

export type SermonTheme = CollectionEntry<'sermonThemes'>;
export type Sermon = CollectionEntry<'sermons'>;
export type Video = CollectionEntry<'videos'>;

export type PlayableMedia = {
	videoUrl?: string;
	videoFile?: string;
};

export type MediaSource =
	| { type: 'file'; src: string; mime: string }
	| { type: 'embed'; src: string }
	| { type: 'missing' };

export async function getSermonThemes() {
	const themes = await getCollection('sermonThemes');
	return themes.sort((a, b) => {
		if (b.data.year !== a.data.year) return b.data.year - a.data.year;
		return a.data.title.localeCompare(b.data.title);
	});
}

export async function getSermons() {
	const sermons = await getCollection('sermons');
	return sermons.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getVideos() {
	const videos = await getCollection('videos');
	return videos.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function groupThemesByYear(themes: SermonTheme[]) {
	const years = new Map<number, SermonTheme[]>();

	for (const theme of themes) {
		const group = years.get(theme.data.year) ?? [];
		group.push(theme);
		years.set(theme.data.year, group);
	}

	return [...years.entries()].map(([year, items]) => ({ year, themes: items }));
}

export function sermonsForTheme(sermons: Sermon[], themeId: string) {
	return sermons.filter((sermon) => sermon.data.theme === themeId);
}

export function themeCover(theme: SermonTheme, sermons: Sermon[]) {
	return theme.data.cover ?? sermonsForTheme(sermons, theme.id)[0]?.data.thumbnail;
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

export function mediaSource(item: PlayableMedia): MediaSource {
	const file = item.videoFile?.trim();
	if (file) {
		return { type: 'file', src: file, mime: mimeFromPath(file) };
	}

	const rawUrl = item.videoUrl?.trim();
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
