import {
	CHURCH_ADDRESS,
	MAPS_DIRECTIONS_URL,
	MAPS_EMBED_URL,
	MAPS_PLACE_URL,
} from '../consts';
import type { Locale } from '../i18n';

export interface CmsUpcomingEvent {
	id: string;
	title: string;
	type: string | null;
	description: string | null;
	starts_at: string;
	ends_at: string;
	timezone: string;
	location_name: string | null;
	location_url: string | null;
	image_url: string | null;
	badge_text: string | null;
	speaker_name: string | null;
	speaker_description: string | null;
	recurrence: 'none' | 'weekly' | 'monthly' | 'yearly';
	published: boolean;
	next_start: string;
	next_end: string;
}

export interface SiteEvent {
	id: string;
	slug: string;
	title: string;
	summary: string;
	details: string[];
	location: string;
	date: string;
	time: string;
	imageUrl: string | null;
	imageAlt: string;
	mapTitle: string;
	address: string;
	placeUrl: string;
	directionsUrl: string;
	embedUrl: string;
	calendarUrl: string;
	startDate: string;
	endDate: string;
	badge: string | null;
	type: string | null;
	speakerName: string | null;
	speakerDescription: string | null;
	recurrence: CmsUpcomingEvent['recurrence'];
}

const DEFAULT_API_URL = 'https://eventcms.vercel.app/api/events';
const DEFAULT_API_KEY = 'sb_publishable_1PZMNHNGQGEDU-gM1HqYyA_lG7JJ91F';

let eventsPromise: Promise<CmsUpcomingEvent[]> | undefined;

function apiUrl() {
	return import.meta.env.EVENTS_API_URL || DEFAULT_API_URL;
}

function apiKey() {
	return import.meta.env.EVENTS_API_KEY || DEFAULT_API_KEY;
}

function isPublicHttpUrl(value: string | null | undefined): value is string {
	if (!value) return false;
	try {
		const url = new URL(value);
		return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.includes('.');
	} catch {
		return false;
	}
}

function slugify(title: string, id: string) {
	const base = title
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	return `${base || 'event'}-${id.slice(0, 8)}`;
}

function localeTag(locale: Locale) {
	return locale === 'sq' ? 'sq-AL' : 'en-GB';
}

function formatDate(iso: string, timeZone: string, locale: Locale) {
	return new Intl.DateTimeFormat(localeTag(locale), {
		timeZone,
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	}).format(new Date(iso));
}

function formatTime(iso: string, timeZone: string, locale: Locale) {
	return new Intl.DateTimeFormat(localeTag(locale), {
		timeZone,
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23',
	}).format(new Date(iso));
}

function splitDetails(description: string | null, title: string) {
	const paragraphs = (description ?? '')
		.split(/\n+/)
		.map((part) => part.trim())
		.filter(Boolean);
	return paragraphs.length > 0 ? paragraphs : [title];
}

function isGoogleMapsUrl(value: string) {
	try {
		const url = new URL(value);
		return (
			url.hostname === 'maps.app.goo.gl' ||
			url.hostname === 'goo.gl' ||
			url.hostname.endsWith('google.com') ||
			url.hostname.endsWith('google.al')
		);
	} catch {
		return false;
	}
}

function toCalendarStamp(iso: string) {
	return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function weekdayCode(iso: string, timeZone: string) {
	const weekday = new Intl.DateTimeFormat('en-US', {
		timeZone,
		weekday: 'short',
	}).format(new Date(iso));
	const codes: Record<string, string> = {
		Sun: 'SU',
		Mon: 'MO',
		Tue: 'TU',
		Wed: 'WE',
		Thu: 'TH',
		Fri: 'FR',
		Sat: 'SA',
	};
	return codes[weekday] ?? 'SU';
}

function googleCalendarUrl(event: CmsUpcomingEvent, title: string, details: string, location: string) {
	const params = new URLSearchParams({
		action: 'TEMPLATE',
		text: title,
		dates: `${toCalendarStamp(event.next_start)}/${toCalendarStamp(event.next_end)}`,
		details,
		location,
		ctz: event.timezone || 'Europe/Tirane',
	});

	if (event.recurrence === 'weekly') {
		params.set('recur', `RRULE:FREQ=WEEKLY;BYDAY=${weekdayCode(event.next_start, event.timezone)}`);
	} else if (event.recurrence === 'monthly') {
		params.set('recur', 'RRULE:FREQ=MONTHLY');
	} else if (event.recurrence === 'yearly') {
		params.set('recur', 'RRULE:FREQ=YEARLY');
	}

	return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function mapLinks(location: string, locationUrl: string | null) {
	if (isPublicHttpUrl(locationUrl) && isGoogleMapsUrl(locationUrl)) {
		return {
			address: location,
			placeUrl: locationUrl,
			directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location)}`,
			embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(location)}&z=16&output=embed`,
		};
	}

	if (location && location !== CHURCH_ADDRESS) {
		return {
			address: location,
			placeUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`,
			directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location)}`,
			embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(location)}&z=16&output=embed`,
		};
	}

	return {
		address: CHURCH_ADDRESS,
		placeUrl: MAPS_PLACE_URL,
		directionsUrl: MAPS_DIRECTIONS_URL,
		embedUrl: MAPS_EMBED_URL,
	};
}

async function fetchCmsEvents(): Promise<CmsUpcomingEvent[]> {
	const response = await fetch(apiUrl(), {
		headers: {
			apikey: apiKey(),
		},
	});

	if (!response.ok) {
		throw new Error(`Events API request failed with status ${response.status}`);
	}

	const payload = (await response.json()) as { events?: CmsUpcomingEvent[] };
	return (payload.events ?? []).filter((event) => event.published);
}

export function getCmsEvents() {
	if (!eventsPromise) {
		eventsPromise = fetchCmsEvents();
	}
	return eventsPromise;
}

export function toSiteEvent(event: CmsUpcomingEvent, locale: Locale): SiteEvent {
	const location = event.location_name?.trim() || CHURCH_ADDRESS;
	const startDateLabel = formatDate(event.next_start, event.timezone, locale);
	const endDateLabel = formatDate(event.next_end, event.timezone, locale);
	const details = splitDetails(event.description, event.title);
	const maps = mapLinks(location, event.location_url);

	return {
		id: event.id,
		slug: slugify(event.title, event.id),
		title: event.title,
		summary: details[0],
		details,
		location,
		date: startDateLabel === endDateLabel ? startDateLabel : `${startDateLabel} – ${endDateLabel}`,
		time: `${formatTime(event.next_start, event.timezone, locale)}-${formatTime(event.next_end, event.timezone, locale)}`,
		imageUrl: isPublicHttpUrl(event.image_url) ? event.image_url : null,
		imageAlt: event.title,
		mapTitle:
			locale === 'sq' ? `Harta që tregon ${location}` : `Map showing ${location}`,
		...maps,
		calendarUrl: googleCalendarUrl(event, event.title, details.join('\n\n'), maps.address),
		startDate: event.next_start,
		endDate: event.next_end,
		badge: event.badge_text,
		type: event.type,
		speakerName: event.speaker_name,
		speakerDescription: event.speaker_description,
		recurrence: event.recurrence,
	};
}

export async function getSiteEvents(locale: Locale) {
	const events = await getCmsEvents();
	return events.map((event) => toSiteEvent(event, locale));
}

export async function getSiteEvent(slug: string, locale: Locale) {
	const events = await getSiteEvents(locale);
	return events.find((event) => event.slug === slug);
}
