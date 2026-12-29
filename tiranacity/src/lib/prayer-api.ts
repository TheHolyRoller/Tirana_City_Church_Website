import type { Locale } from '../i18n';

export type PrayedFor = 'myself' | 'family' | 'friend' | 'other';
export type PrayerCategory =
	| 'health'
	| 'family'
	| 'grief'
	| 'finances'
	| 'work_school'
	| 'guidance'
	| 'thanksgiving'
	| 'other';
export type PrayerStatus = 'open' | 'in_progress' | 'answered';
export type PrayerUpdateKind = 'progress' | 'answered';

export interface CongregationPrayerRequest {
	id: string;
	display_name: string | null;
	request_body: string;
	prayed_for: PrayedFor | null;
	category: PrayerCategory | null;
	is_urgent: boolean;
	status: PrayerStatus;
	created_at: string;
	expires_at: string;
}

export interface CongregationPrayerUpdate {
	id: string;
	prayer_request_id: string;
	kind: PrayerUpdateKind;
	body: string;
	created_at: string;
}

export interface CongregationPrayerBoard {
	requests: CongregationPrayerRequest[];
	updates: CongregationPrayerUpdate[];
}

const DEFAULT_SUPABASE_URL = 'https://nswtwvlmvadvfgchnaqn.supabase.co';
const DEFAULT_API_KEY = 'sb_publishable_1PZMNHNGQGEDU-gM1HqYyA_lG7JJ91F';
const DEFAULT_SUBMIT_URL = 'https://eventcms.vercel.app/api/prayer';

export function supabaseUrl() {
	return import.meta.env.SUPABASE_URL || DEFAULT_SUPABASE_URL;
}

export function supabaseKey() {
	return import.meta.env.EVENTS_API_KEY || DEFAULT_API_KEY;
}

export function prayerSubmitUrl() {
	if (import.meta.env.PRAYER_SUBMIT_URL) {
		return import.meta.env.PRAYER_SUBMIT_URL;
	}

	if (import.meta.env.DEV) {
		return 'http://localhost:3000/api/prayer';
	}

	const eventsUrl = import.meta.env.EVENTS_API_URL;
	if (typeof eventsUrl === 'string' && eventsUrl.includes('/api/events')) {
		return eventsUrl.replace('/api/events', '/api/prayer');
	}

	return DEFAULT_SUBMIT_URL;
}

export function cmsOrigin() {
	try {
		return new URL(prayerSubmitUrl()).origin;
	} catch {
		return 'https://eventcms.vercel.app';
	}
}

function restHeaders() {
	const key = supabaseKey();
	return {
		apikey: key,
		Authorization: `Bearer ${key}`,
	};
}

async function fetchCongregationBoard(): Promise<CongregationPrayerBoard> {
	const base = supabaseUrl().replace(/\/$/, '');
	const [requestsResponse, updatesResponse] = await Promise.all([
		fetch(
			`${base}/rest/v1/congregation_prayer_requests?select=id,display_name,request_body,prayed_for,category,is_urgent,status,created_at,expires_at&order=is_urgent.desc,created_at.desc`,
			{ headers: restHeaders() },
		),
		fetch(
			`${base}/rest/v1/congregation_prayer_request_updates?select=id,prayer_request_id,kind,body,created_at&order=created_at.asc`,
			{ headers: restHeaders() },
		),
	]);

	if (!requestsResponse.ok) {
		throw new Error(`Prayer API request failed with status ${requestsResponse.status}`);
	}

	const requests = (await requestsResponse.json()) as CongregationPrayerRequest[];
	const updates = updatesResponse.ok
		? ((await updatesResponse.json()) as CongregationPrayerUpdate[])
		: [];

	return { requests, updates };
}

export function getCongregationPrayerBoard() {
	return fetchCongregationBoard();
}

const SQ_MONTHS = [
	'janar',
	'shkurt',
	'mars',
	'prill',
	'maj',
	'qershor',
	'korrik',
	'gusht',
	'shtator',
	'tetor',
	'nëntor',
	'dhjetor',
];

export function formatPrayerDate(iso: string, locale: Locale) {
	const date = new Date(iso);
	if (locale === 'sq') {
		return `${date.getUTCDate()} ${SQ_MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
	}

	return new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC',
	}).format(date);
}
