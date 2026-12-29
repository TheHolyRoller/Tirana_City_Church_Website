// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	site: 'https://tiranacitychurch.com',
	i18n: {
		defaultLocale: 'en',
		locales: ['en', 'sq'],
		routing: {
			prefixDefaultLocale: false,
		},
	},
	integrations: [
		mdx(),
		sitemap({
			i18n: {
				defaultLocale: 'en',
				locales: {
					en: 'en',
					sq: 'sq',
				},
			},
		}),
	],
	fonts: [
		{
			provider: fontProviders.local(),
			name: 'Satoshi',
			cssVariable: '--font-satoshi',
			fallbacks: ['sans-serif'],
			options: {
				variants: [
					{
						src: ['./fonts/Satoshi-Variable.woff2'],
						weight: '300 900',
						style: 'normal',
						display: 'swap',
					},
				],
			},
		},
		{
			provider: fontProviders.local(),
			name: 'Panchang',
			cssVariable: '--font-panchang',
			fallbacks: ['sans-serif'],
			options: {
				variants: [
					{
						src: ['./fonts/Panchang-Variable.woff2'],
						weight: '200 800',
						style: 'normal',
						display: 'swap',
					},
				],
			},
		},
	],
});
