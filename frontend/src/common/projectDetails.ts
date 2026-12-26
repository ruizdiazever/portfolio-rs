import { BerliLink, RaauLink } from "./consts";

export interface ProjectDetail {
  title: string;
  tagline: { en: string; zh: string };
  body: { en: string; zh: string };
  /** The case in short sections. Only state what can be checked. */
  sections?: Array<{
    title: { en: string; zh: string };
    text: { en: string; zh: string };
    link?: { label: string; url: string };
    /** A 4:3 capture in src/assets/projects. */
    image?: { name: string; alt: { en: string; zh: string } };
  }>;
  stack: string[];
  repository?: string;
  /** The live site, when the work is public but the code is not. */
  website?: string;
}

export const projectDetails: Record<string, ProjectDetail> = {
  "berli-system": {
    title: "BERLi",
    tagline: {
      en: "Two products under one name: a work OS for teams, and a reading app for tutors, families and students.",
      zh: "同一个名字下的两款产品：面向团队的工作操作系统，以及面向导师、家庭与学生的阅读应用。",
    },
    body: {
      en: "I am co-founder of BERLi. It is hosted in the EU, on infrastructure we run.",
      zh: "我是 BERLi 的联合创始人。它托管在欧盟，运行在我们自己的基础设施上。",
    },
    sections: [
      {
        title: { en: "BERLi for People", zh: "BERLi for People" },
        text: {
          en: "The work OS for async teams. Projects, timesheets, notes, expenses, documents and HR live in one workspace, in 12 languages. Each organization switches modules on or off.",
          zh: "面向异步团队的工作操作系统。项目、工时、笔记、报销、文档与 HR 都在同一个工作空间里，支持 12 种语言。每个组织可以按需开启或关闭模块。",
        },
        link: { label: "berli.app", url: BerliLink.url },
        image: {
          name: "berli-people",
          alt: {
            en: "BERLi for People home page, with the product dashboard: contracts, employees, clients, workload and a calendar",
            zh: "BERLi for People 首页，展示产品仪表盘：合同、员工、客户、工作量与日历",
          },
        },
      },
      {
        title: { en: "BERLi for Edu", zh: "BERLi for Edu" },
        text: {
          en: "Every kid gets their own library, with AI help on every page: ask what happened, who someone is or what a word means, by voice or by typing. Kids sign in with a badge instead of an email. A whiteboard tutor called Manul and three learning games come next.",
          zh: "每个孩子都有自己的书库，每一页都有 AI 帮助：可以用语音或文字询问发生了什么、某个人物是谁、某个词是什么意思。孩子用徽章登录，不需要邮箱。接下来是白板导师 Manul 和三款学习游戏。",
        },
        link: {
          label: "berli.app/en/berli/edu",
          url: "https://www.berli.app/en/berli/edu",
        },
        image: {
          name: "berli-edu",
          alt: {
            en: "BERLi for Edu home page: Learning is better with a friend, with illustrated cats",
            zh: "BERLi for Edu 首页：Learning is better with a friend，配有猫咪插画",
          },
        },
      },
      {
        title: { en: "How it is built", zh: "如何构建" },
        text: {
          en: "The API is Rust and Axum with SQLx and Postgres. Redis holds sessions and queues. The interface is Astro and Svelte.",
          zh: "API 使用 Rust、Axum、SQLx 与 Postgres；Redis 负责会话与队列；界面使用 Astro 与 Svelte。",
        },
      },
      {
        title: { en: "What every module shares", zh: "模块的共同基础" },
        text: {
          en: "Identity, RBAC, and audit sit below the modules, so none of them has its own version of who can do what. Passkeys come first at sign-in, and AI features can be switched off per organization. The code is private while the platform is in progress.",
          zh: "身份、RBAC 与审计位于所有模块之下，任何模块都不需要自己再实现一套权限。登录优先使用通行密钥，AI 功能可以按组织关闭。平台仍在开发中，代码暂不公开。",
        },
      },
    ],
    stack: [
      "Rust",
      "Axum",
      "SQLx",
      "Postgres",
      "Redis",
      "Astro",
      "Svelte",
      "Docker",
      "Proxmox",
      "Caddy",
    ],
  },
  "picu-iot": {
    title: "Picu IoT",
    tagline: {
      en: "An IoT stack built in Rust.",
      zh: "用 Rust 构建的 IoT 技术栈。",
    },
    body: {
      en: "Picu is an IoT stack built around Rust: an Axum and GraphQL API, Postgres and Redis for state, and a Svelte dashboard. The stack is small: an API, a state layer, and a dashboard.",
      zh: "Picu 是一套以 Rust 为核心的 IoT 技术栈：Axum 与 GraphQL API、Postgres 与 Redis 状态层，以及 Svelte 仪表盘。整套系统保持精简：一个 API、一层状态、一个仪表盘。",
    },
    stack: ["Rust", "Axum", "GraphQL", "Postgres", "Redis", "Svelte", "Docker"],
  },
  "raau-design": {
    title: "RAAU Design",
    tagline: {
      en: "An online store for a design studio, with its own API in Rust.",
      zh: "一家设计工作室的在线商店，配有自己的 Rust API。",
    },
    body: {
      en: "RAAU designs objects such as the Utopia lamp. I build what runs behind the store: the API, the database and the infrastructure. A colleague leads the storefront. It is still in progress.",
      zh: "RAAU 设计 Utopia 灯具这样的物件。我负责商店背后的部分：API、数据库与基础设施；店面由一位同事主导。项目仍在进行中。",
    },
    sections: [
      {
        title: { en: "The storefront", zh: "店面" },
        text: {
          en: "Large images and little else, so the object does the talking. Pages are rendered on the server with Astro, and Svelte handles the parts that move: cart, wishlist and account. It speaks English, Italian and Danish.",
          zh: "大图为主，其余从简，让物件自己说话。页面由 Astro 在服务器端渲染，Svelte 负责需要交互的部分：购物车、心愿单与账户。支持英语、意大利语与丹麦语。",
        },
        image: {
          name: "raau-home",
          alt: {
            en: "RAAU home page: the Utopia pendant lamp lit against a black background",
            zh: "RAAU 首页：黑色背景中点亮的 Utopia 吊灯",
          },
        },
      },
      {
        title: { en: "From product to payment", zh: "从商品到付款" },
        text: {
          en: "A guest can fill a cart before having an account. The cart lives in Redis for 24 hours and joins the account at sign-in. At checkout the browser sends only products and quantities; the API reads the prices from Postgres and opens the Stripe session.",
          zh: "访客无需账户即可使用购物车。购物车在 Redis 中保留 24 小时，登录后并入账户。结账时浏览器只发送商品与数量，由 API 从 Postgres 读取价格并创建 Stripe 会话。",
        },
        image: {
          name: "raau-product",
          alt: {
            en: "RAAU product page: a large product image with the order panel over it",
            zh: "RAAU 商品页：大幅商品图，上方叠放订购面板",
          },
        },
      },
      {
        title: { en: "Signing in without a password", zh: "无密码登录" },
        text: {
          en: "People sign in with an emailed link or with Google. Each account lists its open sessions, with device and location, and can close any of them.",
          zh: "用户通过邮件链接或 Google 登录。每个账户都能看到自己的活动会话及其设备与位置，并可随时关闭。",
        },
      },
    ],
    stack: [
      "Astro",
      "Svelte",
      "Rust",
      "Axum",
      "SQLx",
      "Postgres",
      "Redis",
      "Stripe",
      "Docker",
      "Proxmox",
      "Caddy",
    ],
    website: RaauLink.url,
  },
};
