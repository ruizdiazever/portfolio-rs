import { z } from "zod";
import experiencesData from "$lib/assets/experiences.json";

const cvText = z.object({
  en: z.string(),
  zh: z.string(),
});
const cvList = z.object({
  en: z.array(z.string()),
  zh: z.array(z.string()),
});

const entrySchema = z.object({
  startDate: z.coerce.date(),
  endDate: z.coerce.date().nullable(),
  position: cvText,
  company: cvText,
  url: z.url().nullable(),
  location: cvText,
  highlights: cvList,
  /** What the home shows. Older jobs have none and take a single line. */
  summary: z
    .object({
      title: cvText,
      detail: cvText,
      figures: z.array(z.object({ value: z.string(), label: cvText })),
    })
    .nullable(),
  current: z.boolean(),
});

const entriesDataSchema = z.object({
  entries: z.array(entrySchema),
});

export type Entry = z.infer<typeof entrySchema>;

let cache: Entry[] | undefined;

export function getEntriesFromJson(): Entry[] {
  if (cache) return cache;

  const result = entriesDataSchema.safeParse(experiencesData);
  if (!result.success) {
    throw new Error(`Invalid JSON structure: ${result.error.message}`);
  }

  cache = result.data.entries;
  return cache;
}
