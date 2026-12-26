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
/** Dates and labels hang in the left column; the text they name sits beside them. */
const LABEL_WIDTH = 94;
const LEADING = 1.3;

/**
 * The quiet grid of the CV page: hairlines, labels on the left, text on the
 * right. Section titles keep a line of their own, because applicant tracking
 * systems find sections by that line; a title beside its content is read as
 * part of the first sentence. Real text, reading order and embedded fonts.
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
    margins: { top: 36, bottom: 30, left: MARGIN, right: MARGIN },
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
    keepTogether(34 + firstBlock);
    const rule = doc.y + 8;
    doc.markContent("Artifact", { type: "Layout" });
    doc.moveTo(MARGIN, rule).lineTo(right, rule).lineWidth(0.5).strokeColor(RULE).stroke();
    doc.endMarkedContent();
    tag("H2", () => {
      style("semibold", 11, INK).text(title, MARGIN, rule + 8, { width: right - MARGIN });
    });
    doc.y += 4;
    draw();
  };

  const lastLineWidth = (text: string, max: number) => {
    let line = "";
    for (const word of text.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      line = line && doc.widthOfString(next) > max ? word : next;
    }
    return doc.widthOfString(line);
  };

  /** Narrows a paragraph only when its last line would hold a lone word. */
  const prettyWidth = (text: string, max: number) => {
    const height = (value: number) =>
      doc.heightOfString(text, { width: value, lineGap: LEADING });
    const limit = height(max);
    let best = max;
    while (
      lastLineWidth(text, best) < max * 0.15 &&
      best > max * 0.8 &&
      height(best - 6) <= limit
    ) {
      best -= 6;
    }
    return best;
  };

  const paragraph = (text: string, x: number) =>
    tag("P", () => {
      style("regular", 9, BODY).text(text, x, doc.y, {
        width: prettyWidth(text, right - x),
        lineGap: LEADING,
      });
    });

  /** The label is drawn after its text, so it follows the heading it dates. */
  const label = (text: string, y: number) =>
    style("regular", 8.2, MUTED).text(text, MARGIN, y, { lineBreak: false });

  const titleRow = (title: string, detail: string, period: string) => {
    const y = doc.y;
    tag("H3", () => {
      style("semibold", 9.5, INK).text(title, left, y, { width, continued: true });
      style("regular", 9.5, BODY).text(`, ${detail}`);
    });
    const after = doc.y;
    tag("P", () => {
      label(period, y + 0.8);
    });
    doc.y = after + 2.5;
  };

  const bulletHeight = (items: string[]) => {
    style("regular", 9, BODY);
    return items.reduce(
      (sum, item) => sum + doc.heightOfString(item, { width: width - 9, lineGap: LEADING }) + 1.5,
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
          style("regular", 9, BODY).text(item, left + 9, y, {
            width: prettyWidth(item, width - 9),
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

  section(cv.headings.summary, 50, () => paragraph(cv.summary, MARGIN));

  section(cv.headings.experience, 60, () => {
    cv.experience.forEach((entry, index) => {
      if (index > 0) doc.y += 6;
      keepTogether(16 + bulletHeight(entry.highlights));
      titleRow(entry.position, `${entry.company}, ${entry.location}`, entry.period);
      bullets(entry.highlights);
    });
  });

  section(cv.headings.projects, 30, () => {
    const y = doc.y;
    root.add(
      doc.struct("H3", {}, [
        doc.struct("Link", {}, () => {
          style("semibold", 9.5, INK).text(cv.project.name, MARGIN, y - 0.4, {
            lineBreak: false,
            link: cv.project.url,
          });
        }),
      ]),
    );
    doc.y = y;
    paragraph(cv.project.description, left);
  });

  section(cv.headings.skills, 80, () => {
    for (const group of cv.skills) {
      const y = doc.y;
      const items = group.items.join(", ");
      tag("P", () => {
        label(group.name, y + 0.4);
        style("regular", 9, BODY).text(items, left, y, {
          width: prettyWidth(items, width),
          lineGap: LEADING,
        });
      });
      doc.y += 1.5;
    }
  });

  section(cv.headings.education, 14, () =>
    titleRow(cv.education.degree, cv.education.school, cv.education.period),
  );

  section(cv.headings.languages, 14, () =>
    paragraph(cv.languages.map(({ name, level }) => `${name} (${level})`).join(", "), MARGIN),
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
