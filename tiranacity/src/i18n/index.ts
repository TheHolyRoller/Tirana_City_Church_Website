import { en, type Messages } from './en';
import { sq } from './sq';

export type Locale = 'en' | 'sq';

export const locales: Locale[] = ['en', 'sq'];

const dictionaries: Record<Locale, Messages> = { en, sq };

export function getLocale(url: URL): Locale {
	const segment = url.pathname.split('/').filter(Boolean)[0];
	return segment === 'sq' ? 'sq' : 'en';
}

export function getMessages(locale: Locale): Messages {
	return dictionaries[locale];
}

export function stripLocale(pathname: string): string {
	if (pathname === '/sq' || pathname === '/sq/') return '/';
	if (pathname.startsWith('/sq/')) {
		const rest = pathname.slice(3);
		return rest.length > 0 ? rest : '/';
	}
	return pathname || '/';
}

export function localizePath(pathname: string, locale: Locale): string {
	const bare = stripLocale(pathname);
	if (locale === 'en') return bare;
	if (bare === '/') return '/sq/';
	return `/sq${bare.startsWith('/') ? bare : `/${bare}`}`;
}

export type { Messages };
