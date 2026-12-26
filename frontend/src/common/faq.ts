import * as m from "@paraglide/messages.js";
import { getLocale } from "@paraglide/runtime";
import type { FaqEntry } from "$lib/common/schema";
import { getUrls } from "$lib/common/urls";

export type FaqItem = FaqEntry & { link: { label: string; href: string } };

/**
 * The questions the site answers about itself. The visible list and the
 * FAQPage JSON-LD read this one source, so the markup can never describe a
 * question the page does not show.
 */
export function faqEntries(): FaqItem[] {
  const urls = getUrls();
  return [
    {
      question: m.faqQ1(),
      answer: m.faqA1(),
      link: { label: m.faqL1(), href: urls.cv },
    },
    {
      question: m.faqQ2(),
      answer: m.faqA2(),
      link: { label: m.faqL2(), href: `/${getLocale()}/projects/berli-system` },
    },
    {
      question: m.faqQ3(),
      answer: m.faqA3(),
      link: { label: m.faqL3(), href: urls.contact },
    },
    {
      question: m.faqQ4(),
      answer: m.faqA4(),
      link: { label: m.faqL4(), href: "/agent.md" },
    },
  ];
}
