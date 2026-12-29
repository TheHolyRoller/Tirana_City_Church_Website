import { prayerSubmitUrl, supabaseKey } from './prayer-api';

export function contactSubmitUrl() {
	if (import.meta.env.CONTACT_SUBMIT_URL) {
		return import.meta.env.CONTACT_SUBMIT_URL;
	}

	if (import.meta.env.DEV) {
		return 'http://localhost:3000/api/contact';
	}

	const prayerUrl = prayerSubmitUrl();
	if (prayerUrl.includes('/api/prayer')) {
		return prayerUrl.replace('/api/prayer', '/api/contact');
	}

	return 'https://eventcms.vercel.app/api/contact';
}

export function contactApiKey() {
	return supabaseKey();
}
