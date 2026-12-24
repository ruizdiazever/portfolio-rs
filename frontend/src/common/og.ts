import { getPosts } from "$lib/common/getPosts";
import { getProjectsFromJson } from "$lib/common/getProjectCards";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
});

export interface OgContent {
    kicker: string;
    title: string;
    description: string;
    footer: string;
}

const home: OgContent = {
    kicker: "Senior backend engineer in Rome",
    title: "Ever Ruiz Diaz",
    description: "APIs, data pipelines and databases that have to work, in Python and Rust.",
    footer: "Rome, Italy",
};

const staticPages: Record<string, OgContent> = {
    home,
    "sections/about": {
        kicker: "About",
        title: "Ever Ruiz Diaz",
        description:
            "Senior backend engineer, tinkerer, and Rust evangelist in Rome.",
        footer: "Rome, Italy",
    },
    "sections/contact": {
        kicker: "Contact",
        title: "Let’s talk",
        description:
            "A systems problem, a Rust project, or a role in mind. Tell me what you are building.",
        footer: "Rome, Italy",
    },
    "sections/library": {
        kicker: "Library",
        title: "Library",
        description: "Games, books, papers, and comics I keep within reach.",
        footer: "Games, books, papers, comics",
    },
    "sections/privacy": {
        kicker: "Privacy",
        title: "Privacy",
        description:
            "Cookieless analytics, view counts, and the feedback you choose to send.",
        footer: "Rome, Italy",
    },
    "sections/cv": {
        kicker: "CV",
        title: "Ever Ruiz Diaz",
        description:
            "Senior backend engineer in Rome. Experience, skills and languages, with a PDF.",
        footer: "Python, Rust, PostgreSQL",
    },
    "blog/articles": {
        kicker: "Writing",
        title: "Writing",
        description:
            "Notes on Rust, systems, and the craft of building software.",
        footer: "Rust, systems, design",
    },
};

export async function getOgContent(key: string): Promise<OgContent> {
    const normalized = key.replace(/^\/+|\/+$/g, "") || "home";

    if (staticPages[normalized]) return staticPages[normalized];

    const posts = getPosts();
    const post = posts.find((entry) => entry.url === `/${normalized}`);
    if (post) {
        const tagCount = post.tags.length;
        return {
            kicker: "Writing",
            title: post.title.en,
            description: post.description.en,
            footer: `${dateFormatter.format(post.date)} · ${tagCount} ${tagCount === 1 ? "tag" : "tags"}`,
        };
    }

    const projects = getProjectsFromJson();
    const project = projects.find((entry) => entry.url === `/${normalized}`);
    if (project) {
        return {
            kicker: "Selected work",
            title: project.title,
            description: project.description.en,
            footer: "In progress",
        };
    }

    return home;
}
