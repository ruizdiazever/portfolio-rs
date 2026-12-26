import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import PDFDocument from "pdfkit";
import decompress from "woff2-encoder/decompress";
import { getCv, type CvLocale } from "./cv";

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
const RULE = "#e0e0e0";
const MARGIN = 48;

/**
 * Single column, real text, standard headings and embedded fonts: the layout
 * applicant tracking systems parse reliably. Tagged, so screen readers get
 * headings, lists and a reading order.
 */
async function render(locale: CvLocale): Promise<Buffer> {
  const cv = getCv(locale);
  const [regular, medium, semibold] = await Promise.all([
    font(400),
    font(500),
    font(600),
  ]);
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: 38, bottom: 34, left: MARGIN, right: MARGIN },
    pdfVersion: "1.7",
    tagged: true,
    lang: locale,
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

  const width = doc.page.width - MARGIN * 2;
  const bottom = () => doc.page.height - doc.page.margins.bottom;
  const root = doc.struct("Document");
  doc.addStructure(root);

  const tag = (type: string, draw: () => void) =>
    root.add(doc.struct(type, {}, draw));
  const style = (name: string, size: number, color: string) =>
    doc.font(name).fontSize(size).fillColor(color);
  const keepTogether = (height: number) => {
    if (doc.y + height > bottom()) doc.addPage();
  };

  const heading = (title: string, following = 40) => {
    keepTogether(30 + following);
    doc.y += 9;
    tag("H2", () => {
      style("semibold", 11.5, INK).text(title, MARGIN, doc.y, { width });
    });
    const y = doc.y + 3;
    doc.markContent("Artifact", { type: "Layout" });
    doc.moveTo(MARGIN, y).lineTo(MARGIN + width, y).lineWidth(0.5).strokeColor(RULE).stroke();
    doc.endMarkedContent();
    doc.y = y + 6;
  };

  const titleRow = (title: string, detail: string, aside: string) => {
    const y = doc.y;
    style("regular", 9, MUTED);
    const asideWidth = doc.widthOfString(aside) + 2;
    tag("H3", () => {
      style("semibold", 10, INK).text(title, MARGIN, y, {
        width: width - asideWidth - 12,
        continued: true,
      });
      style("regular", 10, BODY).text(`, ${detail}`);
    });
    const after = doc.y;
    tag("P", () => {
      style("regular", 9, MUTED).text(aside, MARGIN + width - asideWidth, y + 0.8, {
        width: asideWidth,
        lineBreak: false,
      });
    });
    doc.x = MARGIN;
    doc.y = after + 2;
  };

  const bulletHeight = (items: string[]) => {
    style("regular", 9.5, BODY);
    return items.reduce(
      (sum, item) => sum + doc.heightOfString(item, { width: width - 12, lineGap: 1.4 }) + 2,
      0,
    );
  };

  tag("H1", () => {
    style("semibold", 21, INK).text(cv.name, MARGIN, doc.y, { width });
  });
  doc.y += 1;
  tag("P", () => {
    style("medium", 11.5, BODY).text(`${cv.headline} · ${cv.location}`, { width });
  });
  doc.y += 5;
  const contactY = doc.y;
  let x = MARGIN;
  cv.contact.forEach((item, index) => {
    style("regular", 9, BODY);
    if (index > 0) {
      doc.markContent("Artifact", { type: "Layout" });
      doc.fillColor(MUTED).text("|", x + 7, contactY, { lineBreak: false });
      doc.endMarkedContent();
      x += 17;
    }
    const itemWidth = doc.widthOfString(item.label);
    tag("Link", () => {
      style("regular", 9, BODY).text(item.label, x, contactY, {
        link: item.url,
        lineBreak: false,
      });
    });
    x += itemWidth;
  });
  doc.x = MARGIN;
  doc.y = contactY + 13;

  heading(cv.headings.summary);
  tag("P", () => {
    style("regular", 9.5, BODY).text(cv.summary, MARGIN, doc.y, { width, lineGap: 1.4 });
  });

  heading(cv.headings.experience, 70);
  cv.experience.forEach((entry, index) => {
    if (index > 0) doc.y += 5;
    keepTogether(16 + bulletHeight(entry.highlights));
    titleRow(entry.position, `${entry.company}, ${entry.location}`, entry.period);

    const list = doc.struct("L");
    root.add(list);
    for (const item of entry.highlights) {
      const y = doc.y;
      const row = doc.struct("LI");
      list.add(row);
      row.add(
        doc.struct("Lbl", {}, () => {
          style("regular", 9.5, MUTED).text("•", MARGIN + 1, y, { lineBreak: false });
        }),
      );
      row.add(
        doc.struct("LBody", {}, () => {
          style("regular", 9.5, BODY).text(item, MARGIN + 12, y, {
            width: width - 12,
            lineGap: 1.4,
          });
        }),
      );
      row.end();
      doc.y += 2;
    }
    list.end();
  });

  heading(cv.headings.projects);
  tag("P", () => {
    style("semibold", 9.5, INK).text(cv.project.name, MARGIN, doc.y, {
      width,
      lineGap: 1.4,
      continued: true,
      link: cv.project.url,
    });
    style("regular", 9.5, BODY).text(`  ${cv.project.description}`, { link: null });
  });

  heading(cv.headings.skills, 80);
  for (const group of cv.skills) {
    tag("P", () => {
      style("semibold", 9.5, INK).text(`${group.name}: `, MARGIN, doc.y, {
        width,
        lineGap: 1.4,
        continued: true,
      });
      style("regular", 9.5, BODY).text(group.items.join(", "));
    });
    doc.y += 1;
  }

  heading(cv.headings.education);
  titleRow(cv.education.degree, cv.education.school, cv.education.period);

  heading(cv.headings.languages, 16);
  tag("P", () => {
    style("regular", 9.5, BODY).text(
      cv.languages.map(({ name, level }) => `${name} (${level})`).join(", "),
      MARGIN,
      doc.y,
      { width },
    );
  });

  root.end();
  doc.end();
  return done;
}

const cache = new Map<CvLocale, Promise<Buffer>>();

/** The data only changes with a deploy, so each language renders once. */
export function getCvPdf(locale: CvLocale): Promise<Buffer> {
  let pdf = cache.get(locale);
  if (!pdf) {
    pdf = render(locale);
    pdf.catch(() => cache.delete(locale));
    cache.set(locale, pdf);
  }
  return pdf;
}
