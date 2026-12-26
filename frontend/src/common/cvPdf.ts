import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import PDFDocument from "pdfkit";
import decompress from "woff2-encoder/decompress";
import { getCv } from "./cv";

const require = createRequire(import.meta.url);

/** pdfkit cannot subset WOFF2, the only format the package ships: unpack it. */
async function font(weight: 400 | 500 | 600): Promise<Buffer> {
  const file = require.resolve(
    `@fontsource/inter/files/inter-latin-${weight}-normal.woff2`,
  );
  return Buffer.from(await decompress(await readFile(file)));
}

const INK = "#000000";
const BODY = "#333333";
const MUTED = "#666666";
const RULE = "#dedede";
const MARGIN = 44;
/** Section titles hang in the left column, as on the CV page. */
const LABEL_WIDTH = 84;
const LEADING = 1.6;

/**
 * The same quiet grid as the CV page: hairlines, titles on the left, content on
 * the right. It stays real text in reading order with standard headings and
 * embedded fonts, which is what applicant tracking systems parse reliably.
 * Tagged, so screen readers get headings, lists and links.
 */
async function render(): Promise<Buffer> {
  const cv = getCv("en");
  const [regular, medium, semibold] = await Promise.all([
    font(400),
    font(500),
    font(600),
  ]);
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: 42, bottom: 34, left: MARGIN, right: MARGIN },
    pdfVersion: "1.7",
    tagged: true,
    lang: "en",
    displayTitle: true,
    info: {
      Title: `${cv.name} - ${cv.headline}`,
      Author: cv.name,
      Subject: "CV",
      Keywords: cv.skills.flatMap((group) => group.items).join(", "),
    },
  });

  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  doc.registerFont("regular", regular);
  doc.registerFont("medium", medium);
  doc.registerFont("semibold", semibold);

  const right = doc.page.width - MARGIN;
  const left = MARGIN + LABEL_WIDTH;
  const width = right - left;
  const root = doc.struct("Document");
  doc.addStructure(root);

  const tag = (type: string, draw: () => void) =>
    root.add(doc.struct(type, {}, draw));
  const style = (name: string, size: number, color: string) =>
    doc.font(name).fontSize(size).fillColor(color);
  const keepTogether = (height: number) => {
    if (doc.y + height > doc.page.height - doc.page.margins.bottom) doc.addPage();
  };

  const section = (title: string, firstBlock: number, draw: () => void) => {
    keepTogether(24 + firstBlock);
    const rule = doc.y + 10;
    doc.markContent("Artifact", { type: "Layout" });
    doc.moveTo(MARGIN, rule).lineTo(right, rule).lineWidth(0.5).strokeColor(RULE).stroke();
    doc.endMarkedContent();
    const y = rule + 11.5;
    tag("H2", () => {
      style("semibold", 9.5, INK).text(title, MARGIN, y, { width: LABEL_WIDTH - 10 });
    });
    doc.y = y;
    draw();
  };

  /** Narrows the lines a little when that keeps a lone word off the last one. */
  const prettyWidth = (text: string, max: number) => {
    const height = (value: number) =>
      doc.heightOfString(text, { width: value, lineGap: LEADING });
    const limit = height(max);
    let best = max;
    while (best - 6 > max * 0.88 && height(best - 6) <= limit) best -= 6;
    return best;
  };

  const paragraph = (text: string) =>
    tag("P", () => {
      style("regular", 9, BODY).text(text, left, doc.y, {
        width: prettyWidth(text, width),
        lineGap: LEADING,
      });
    });

  /** Bold name, quiet detail on the same line, dates on the right edge. */
  const titleRow = (title: string, detail: string | null, aside: string) => {
    const y = doc.y;
    const asideWidth = style("regular", 8.5, MUTED).widthOfString(aside) + 1;
    tag("H3", () => {
      style("semibold", 9.5, INK).text(title, left, y, {
        width: width - asideWidth - 12,
        continued: detail !== null,
      });
      if (detail) style("regular", 9.5, BODY).text(`, ${detail}`);
    });
    const after = doc.y;
    tag("P", () => {
      style("regular", 8.5, MUTED).text(aside, right - asideWidth + 1, y + 0.8, {
        lineBreak: false,
      });
    });
    doc.y = after + 3;
  };

  const bulletHeight = (items: string[]) => {
    style("regular", 9, BODY);
    return items.reduce(
      (sum, item) => sum + doc.heightOfString(item, { width: width - 11, lineGap: LEADING }) + 1.5,
      0,
    );
  };

  const bullets = (items: string[]) => {
    const list = doc.struct("L");
    root.add(list);
    for (const item of items) {
      const y = doc.y;
      const row = doc.struct("LI");
      list.add(row);
      row.add(
        doc.struct("Lbl", {}, () => {
          style("regular", 9, MUTED).text("•", left, y, { lineBreak: false });
        }),
      );
      row.add(
        doc.struct("LBody", {}, () => {
          style("regular", 9, BODY).text(item, left + 11, y, {
            width: prettyWidth(item, width - 11),
            lineGap: LEADING,
          });
        }),
      );
      row.end();
      doc.y += 1.5;
    }
    list.end();
  };

  tag("H1", () => {
    style("semibold", 25, INK).text(cv.name, MARGIN, doc.y, { characterSpacing: -0.55 });
  });
  doc.y += 2;
  tag("P", () => {
    style("regular", 12, MUTED).text(`${cv.headline} · ${cv.location}`, MARGIN, doc.y);
  });
  doc.y += 10;
  const contactY = doc.y;
  let x = MARGIN;
  for (const item of cv.contact) {
    const itemWidth = style("medium", 8.8, INK).widthOfString(item.label);
    tag("Link", () => {
      style("medium", 8.8, INK).text(item.label, x, contactY, {
        link: item.url,
        lineBreak: false,
      });
    });
    x += itemWidth + 18;
  }
  doc.y = contactY + 13;

  section(cv.headings.summary, 50, () => paragraph(cv.summary));

  section(cv.headings.experience, 60, () => {
    cv.experience.forEach((entry, index) => {
      if (index > 0) doc.y += 7;
      keepTogether(16 + bulletHeight(entry.highlights));
      titleRow(entry.position, `${entry.company}, ${entry.location}`, entry.period);
      bullets(entry.highlights);
    });
  });

  section(cv.headings.projects, 40, () => {
    tag("P", () => {
      style("semibold", 9.5, INK).text(cv.project.name, left, doc.y, {
        width,
        link: cv.project.url,
      });
    });
    doc.y += 3;
    paragraph(cv.project.description);
  });

  section(cv.headings.skills, 80, () => {
    const nameWidth = 80;
    for (const group of cv.skills) {
      const y = doc.y;
      tag("P", () => {
        style("regular", 9, MUTED).text(group.name, left, y, { lineBreak: false });
        const items = group.items.join(", ");
        style("regular", 9, INK).text(items, left + nameWidth, y, {
          width: prettyWidth(items, width - nameWidth),
          lineGap: LEADING,
        });
      });
      doc.y += 2;
    }
  });

  section(cv.headings.education, 30, () => {
    titleRow(cv.education.degree, null, cv.education.period);
    paragraph(cv.education.school);
  });

  section(cv.headings.languages, 14, () =>
    paragraph(cv.languages.map(({ name, level }) => `${name} (${level})`).join(", ")),
  );

  root.end();
  doc.end();
  return done;
}

let cache: Promise<Buffer> | undefined;

/** The data only changes with a deploy, so the file renders once. */
export function getCvPdf(): Promise<Buffer> {
  if (!cache) {
    cache = render();
    cache.catch(() => {
      cache = undefined;
    });
  }
  return cache;
}
