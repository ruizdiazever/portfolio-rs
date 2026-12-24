import { getEntriesFromJson } from "./getExperience";
import { CONTACT_EMAIL } from "./consts";
import { seoConfig } from "./seoConfig";

/**
 * One source for the CV page, the PDF and the JSON Resume file. Work history
 * comes from experiences.json, the same data the home page renders.
 *
 * Phone number, street address and identity numbers are left out on purpose:
 * the file is public and indexed.
 */
export const CV_LOCALES = ["en", "it", "es"] as const;
export type CvLocale = (typeof CV_LOCALES)[number] | "zh";

/** The PDF embeds a Latin font, so Chinese readers get the other languages. */
export const cvLanguageNames: Record<(typeof CV_LOCALES)[number], string> = {
  en: "English",
  it: "Italiano",
  es: "Español",
};

export const cvPdfPath = (locale: string) => `/cv/${locale}.pdf`;
export const cvJsonPath = "/cv.json";

const base = seoConfig.baseURL.replace(/\/$/, "");

const intlLocale: Record<CvLocale, string> = {
  en: "en-US",
  zh: "zh-CN",
  it: "it-IT",
  es: "es-ES",
};

const copy = {
  en: {
    headline: "Senior Backend Engineer",
    location: "Rome, Italy",
    summary:
      "Senior backend engineer with 5+ years building and modernizing critical systems, now owning the backend and infrastructure of an IoT product end to end. I design APIs, data pipelines and databases with a focus on performance: a Flask to FastAPI migration tripled throughput and halved latency. I work mainly in Python and Rust, and bring an interest in product and design through TypeScript, Svelte and Astro.",
    present: "Present",
    headings: {
      summary: "Summary",
      experience: "Experience",
      projects: "Projects",
      skills: "Skills",
      education: "Education",
      languages: "Languages",
    },
    skills: ["Languages", "Backend", "Data", "Infrastructure", "Frontend", "AI tooling"],
    project:
      "Co-founder. A modular work OS built on Rust, Axum and Postgres that brings projects, timesheets and HR into one place, and a reading app with AI help for kids. In progress.",
    degree: "Computer Technician in Software",
    school: "Higher technical education, Buenos Aires, Argentina",
    spoken: [
      ["Spanish", "Native"],
      ["Italian", "C2"],
      ["English", "B2"],
    ],
  },
  zh: {
    headline: "高级后端工程师",
    location: "意大利罗马",
    summary:
      "高级后端工程师，5 年以上构建与改造关键系统的经验，目前端到端负责一款 IoT 产品的后端与基础设施。专注于高性能的 API、数据管道与数据库设计：一次从 Flask 到 FastAPI 的迁移让吞吐量提升至 3 倍、延迟减半。主要使用 Python 和 Rust，也通过 TypeScript、Svelte 与 Astro 参与产品和设计。",
    present: "至今",
    headings: {
      summary: "简介",
      experience: "经历",
      projects: "项目",
      skills: "技能",
      education: "教育",
      languages: "语言",
    },
    skills: ["编程语言", "后端", "数据", "基础设施", "前端", "AI 工具"],
    project:
      "联合创始人。用 Rust、Axum 与 Postgres 构建的模块化工作操作系统，把项目、工时与 HR 放在同一个地方；以及为孩子提供 AI 帮助的阅读应用。进行中。",
    degree: "计算机软件技术员",
    school: "高等技术教育，阿根廷布宜诺斯艾利斯",
    spoken: [
      ["西班牙语", "母语"],
      ["意大利语", "C2"],
      ["英语", "B2"],
    ],
  },
  it: {
    headline: "Senior Backend Engineer",
    location: "Roma, Italia",
    summary:
      "Senior backend engineer con oltre 5 anni di esperienza nello sviluppo e nella modernizzazione di sistemi critici. Oggi seguo end to end il backend e l’infrastruttura di un prodotto IoT. Progetto API, pipeline di dati e database con attenzione alle prestazioni: una migrazione da Flask a FastAPI ha triplicato il throughput e dimezzato la latenza. Lavoro soprattutto in Python e Rust, con un interesse per prodotto e design che porto avanti con TypeScript, Svelte e Astro.",
    present: "Presente",
    headings: {
      summary: "Profilo",
      experience: "Esperienza",
      projects: "Progetti",
      skills: "Competenze",
      education: "Istruzione",
      languages: "Lingue",
    },
    skills: ["Linguaggi", "Backend", "Dati", "Infrastruttura", "Frontend", "Strumenti AI"],
    project:
      "Cofondatore. Work OS modulare in Rust, Axum e Postgres che riunisce progetti, timesheet e HR in un unico posto, e un'app di lettura con AI per bambini. In corso.",
    degree: "Tecnico informatico in software",
    school: "Formazione tecnica superiore, Buenos Aires, Argentina",
    spoken: [
      ["Spagnolo", "Madrelingua"],
      ["Italiano", "C2"],
      ["Inglese", "B2"],
    ],
  },
  es: {
    headline: "Senior Backend Engineer",
    location: "Roma, Italia",
    summary:
      "Senior backend engineer con más de 5 años de experiencia construyendo y modernizando sistemas críticos. Hoy me encargo de punta a punta del backend y la infraestructura de un producto IoT. Diseño API, pipelines de datos y bases de datos con foco en el rendimiento: una migración de Flask a FastAPI triplicó el rendimiento y redujo la latencia a la mitad. Trabajo sobre todo en Python y Rust, con un interés por el producto y el diseño que aplico con TypeScript, Svelte y Astro.",
    present: "Actualidad",
    headings: {
      summary: "Perfil",
      experience: "Experiencia",
      projects: "Proyectos",
      skills: "Habilidades",
      education: "Educación",
      languages: "Idiomas",
    },
    skills: ["Lenguajes", "Backend", "Datos", "Infraestructura", "Frontend", "Herramientas de IA"],
    project:
      "Cofundador. Work OS modular en Rust, Axum y Postgres que reúne proyectos, horas y RR. HH. en un solo lugar, y una app de lectura con IA para niños. En curso.",
    degree: "Técnico en Informática, Software",
    school: "Formación técnica superior, Buenos Aires, Argentina",
    spoken: [
      ["Español", "Nativo"],
      ["Italiano", "C2"],
      ["Inglés", "B2"],
    ],
  },
} as const;

const skillItems = [
  ["Python", "Rust", "TypeScript", "SQL", "Bash"],
  ["FastAPI", "Axum", "Flask", "Django", "Pydantic", "REST", "GraphQL"],
  ["PostgreSQL", "Redis", "IoTDB"],
  ["Linux", "Docker", "Docker Swarm", "Proxmox", "Caddy", "NGINX", "GitHub Actions", "GitLab CI/CD", "Prometheus", "Grafana"],
  ["Svelte", "Astro", "Tailwind CSS", "TanStack Query"],
  ["Ollama", "vLLM", "Claude Code"],
];

export function getCv(locale: CvLocale) {
  const text = copy[locale];
  // Dates are plain calendar days, so they must not shift with the server.
  const month = new Intl.DateTimeFormat(intlLocale[locale], {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  return {
    name: "Ever Ruiz Diaz",
    headline: text.headline,
    location: text.location,
    summary: text.summary,
    headings: text.headings,
    contact: [
      { label: CONTACT_EMAIL, url: `mailto:${CONTACT_EMAIL}` },
      { label: "everdev.it", url: base },
      { label: "linkedin.com/in/everdev", url: "https://www.linkedin.com/in/everdev/" },
      { label: "github.com/ruizdiazever", url: "https://github.com/ruizdiazever" },
    ],
    experience: getEntriesFromJson().map((entry) => ({
      position: entry.position[locale],
      company: entry.company[locale],
      url: entry.url,
      location: entry.location[locale],
      startDate: entry.startDate,
      endDate: entry.endDate,
      current: entry.current,
      period: `${month.format(entry.startDate)} - ${entry.endDate ? month.format(entry.endDate) : text.present}`,
      highlights: entry.highlights[locale],
    })),
    project: {
      name: "BERLi",
      url: `${base}/${locale === "zh" ? "zh" : "en"}/projects/berli-system`,
      description: text.project,
    },
    skills: skillItems.map((items, index) => ({
      name: text.skills[index],
      items,
    })),
    education: { degree: text.degree, school: text.school, period: "2019 - 2020" },
    languages: text.spoken.map(([name, level]) => ({ name, level })),
  };
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** The CV in the open JSON Resume format: https://jsonresume.org/schema */
export function jsonResume() {
  const cv = getCv("en");
  return {
    $schema:
      "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: {
      name: cv.name,
      label: cv.headline,
      url: base,
      summary: cv.summary,
      location: { city: "Rome", countryCode: "IT" },
      profiles: [
        { network: "LinkedIn", username: "everdev", url: "https://www.linkedin.com/in/everdev/" },
        { network: "GitHub", username: "ruizdiazever", url: "https://github.com/ruizdiazever" },
      ],
    },
    work: cv.experience.map((entry) => ({
      name: entry.company,
      position: entry.position,
      location: entry.location,
      ...(entry.url ? { url: entry.url } : {}),
      startDate: isoDay(entry.startDate),
      ...(entry.endDate ? { endDate: isoDay(entry.endDate) } : {}),
      highlights: entry.highlights,
    })),
    projects: [cv.project],
    skills: cv.skills.map(({ name, items }) => ({ name, keywords: items })),
    education: [
      {
        institution: cv.education.school,
        area: "Software",
        studyType: cv.education.degree,
        startDate: "2019-02",
        endDate: "2020-12",
      },
    ],
    languages: cv.languages.map(({ name, level }) => ({ language: name, fluency: level })),
    meta: { canonical: `${base}${cvJsonPath}`, version: "v1.0.0" },
  };
}
