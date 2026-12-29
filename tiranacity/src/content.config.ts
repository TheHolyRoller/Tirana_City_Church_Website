import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
	loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			description: z.string(),
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date().optional(),
			heroImage: z.optional(image()),
		}),
});

const gallery = defineCollection({
	loader: glob({ base: './src/content/gallery', pattern: '**/*.{yml,yaml}' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			year: z.number(),
			description: z.string().optional(),
			cover: z.optional(image()),
			photos: z.array(image()).default([]),
			captions: z
				.array(
					z.object({
						image: image(),
						label: z.string().optional(),
					}),
				)
				.default([]),
		}),
});

const media = defineCollection({
	loader: glob({ base: './src/content/media', pattern: '**/*.{yml,yaml}' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			date: z.coerce.date(),
			kind: z.enum(['sermon', 'video']).default('sermon'),
			speaker: z.string().optional(),
			description: z.string().optional(),
			thumbnail: z.optional(image()),
			videoUrl: z.string().optional(),
			videoFile: z.string().optional(),
		}),
});

export const collections = { blog, gallery, media };

