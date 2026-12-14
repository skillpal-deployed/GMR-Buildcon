import slugify from "slugify";
import { Prisma, ProjectStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { getPosts, getProjectBySlug } from "../lib/data";
import {
  contactSchema,
  projectSchema,
  postSchema,
  type ProjectInput,
  type PostInput,
} from "./lib/validators";
import { verifyPassword, signToken, verifyToken } from "./lib/auth";
import { sendContactEmail } from "./lib/mailer";
import { saveUpload, UploadError, type UploadFile } from "./lib/storage";

// Framework-agnostic API. Both the Next.js route handler (app/api/[...path])
// and the standalone Express server (server/app.ts) adapt their requests to
// this shape and call handleApi(), so there is one source of truth.

export type ApiRequest = {
  method: string;
  path: string[]; // URL segments after /api
  query: URLSearchParams;
  body: unknown;
  token?: string; // admin session cookie value
  file?: UploadFile | null;
};

export type ApiResponse = {
  status: number;
  body: unknown;
  setSession?: string; // signed token to store in the session cookie
  clearSession?: boolean;
};

const ok = (data: Record<string, unknown> = {}): ApiResponse => ({
  status: 200,
  body: { ok: true, ...data },
});
const fail = (status: number, error: string): ApiResponse => ({
  status,
  body: { ok: false, error },
});

export async function handleApi(req: ApiRequest): Promise<ApiResponse> {
  try {
    return await route(req);
  } catch (err) {
    if (err instanceof UploadError) return fail(400, err.message);
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return fail(404, "Not found");
    }
    console.error("[api]", err);
    if (err instanceof Prisma.PrismaClientInitializationError) {
      return fail(503, "The database is unavailable right now. Please try again shortly.");
    }
    return fail(500, "Something went wrong. Please try again.");
  }
}

async function route(req: ApiRequest): Promise<ApiResponse> {
  const [section, a, b] = req.path;
  const method = req.method.toUpperCase();

  if (section === "health" && !a && method === "GET") return ok({ service: "gmr-api" });
  if (section === "admin") return adminRoute(req, a, b, method);

  if (section === "projects" && method === "GET") {
    if (!a) {
      const raw = (req.query.get("status") || "").toUpperCase();
      const valid = (["COMPLETED", "ONGOING", "UPCOMING"] as string[]).includes(raw);
      const projects = await prisma.project.findMany({
        where: valid ? { status: raw as ProjectStatus } : {},
        orderBy: [{ menuOrder: "asc" }, { createdAt: "desc" }],
      });
      return ok({ projects });
    }
    const project = await getProjectBySlug(a);
    return project ? ok({ project }) : fail(404, "Not found");
  }

  if (section === "posts" && method === "GET") {
    if (!a) {
      const page = Math.max(1, parseInt(req.query.get("page") || "1", 10) || 1);
      return ok({ ...(await getPosts(page)) });
    }
    const post = await prisma.post.findUnique({ where: { slug: a } });
    return post && post.status === "published" ? ok({ post }) : fail(404, "Not found");
  }

  if (section === "contact" && !a && method === "POST") return contact(req.body);

  return fail(404, "Not found");
}

/* ---- Contact (ported from gmr_handle_contact) ---- */
async function contact(body: unknown): Promise<ApiResponse> {
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message || "Invalid input");
  const { hp, name, email, phone, interest, message } = parsed.data;

  // Honeypot — bots fill this hidden field; pretend success.
  if (hp && hp.trim()) return ok();

  await prisma.contactSubmission.create({
    data: { name, email, phone, interest: interest || null, message: message || null },
  });
  await sendContactEmail({ name, email, phone, interest: interest || "", message: message || "" });
  return ok();
}

/* ---- Admin ---- */
async function adminRoute(
  req: ApiRequest,
  resource: string | undefined,
  idParam: string | undefined,
  method: string
): Promise<ApiResponse> {
  if (resource === "login" && method === "POST") return login(req.body);
  if (resource === "logout" && method === "POST") return { ...ok(), clearSession: true };

  const user = req.token ? verifyToken(req.token) : null;
  if (!user) return fail(401, "Unauthorized");

  if (resource === "me" && method === "GET") return ok({ user });

  if (resource === "upload" && method === "POST") {
    if (!req.file) return fail(400, "No image uploaded (images only, max 8MB).");
    return ok({ url: await saveUpload(req.file) });
  }

  const id = idParam === undefined ? undefined : Number(idParam);
  if (id !== undefined && !Number.isInteger(id)) return fail(404, "Not found");

  if (resource === "projects") return projectsAdmin(req, id, method);
  if (resource === "posts") return postsAdmin(req, id, method);
  if (resource === "submissions") {
    if (id === undefined && method === "GET") {
      const submissions = await prisma.contactSubmission.findMany({
        orderBy: { createdAt: "desc" },
        take: 300,
      });
      return ok({ submissions });
    }
    if (id !== undefined && method === "DELETE") {
      await prisma.contactSubmission.delete({ where: { id } });
      return ok();
    }
  }
  return fail(404, "Not found");
}

async function login(body: unknown): Promise<ApiResponse> {
  const b = (body ?? {}) as Record<string, unknown>;
  const email = String(b.email || "").toLowerCase().trim();
  const password = String(b.password || "");
  if (!email || !password) return fail(400, "Email and password are required");

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return fail(401, "Invalid email or password");
  }
  const session = { id: user.id, email: user.email, name: user.name, role: user.role };
  return { ...ok({ user: session }), setSession: signToken(session) };
}

async function uniqueSlug(base: string, table: "project" | "post", excludeId?: number) {
  const root = slugify(base, { lower: true, strict: true }) || "item";
  let candidate = root;
  let n = 2;
  for (;;) {
    const existing =
      table === "project"
        ? await prisma.project.findUnique({ where: { slug: candidate }, select: { id: true } })
        : await prisma.post.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${root}-${n++}`;
  }
}

function toProjectData(d: ProjectInput, slug: string) {
  return {
    slug,
    title: d.title,
    status: d.status as ProjectStatus,
    excerpt: d.excerpt || null,
    content: d.content || null,
    location: d.location || null,
    tagline: d.tagline || null,
    rera: d.rera || null,
    units: d.units || null,
    config: d.config || null,
    ptype: d.ptype || null,
    parking: d.parking || null,
    transit: d.transit || null,
    map: d.map || null,
    overviewHeading: d.overviewHeading || null,
    overviewLead: d.overviewLead || null,
    brochure: d.brochure || null,
    configs: d.configs,
    floorplanFeatures: d.floorplanFeatures,
    amCommunity: d.amCommunity,
    amInfra: d.amInfra,
    amLifestyle: d.amLifestyle,
    places: d.places,
    specifications: d.specifications,
    inclusions: d.inclusions,
    heroImage: d.heroImage || null,
    floorplanImage: d.floorplanImage || null,
    gallery: d.gallery,
    isSample: d.isSample ?? false,
    menuOrder: d.menuOrder ?? 0,
  };
}

async function projectsAdmin(req: ApiRequest, id: number | undefined, method: string) {
  if (id === undefined) {
    if (method === "GET") {
      const projects = await prisma.project.findMany({
        orderBy: [{ status: "asc" }, { menuOrder: "asc" }, { createdAt: "desc" }],
      });
      return ok({ projects });
    }
    if (method === "POST") {
      const parsed = projectSchema.safeParse(req.body);
      if (!parsed.success) return fail(400, parsed.error.issues[0]?.message || "Invalid input");
      const slug = await uniqueSlug(parsed.data.slug || parsed.data.title, "project");
      const project = await prisma.project.create({ data: toProjectData(parsed.data, slug) });
      return ok({ project });
    }
    return fail(404, "Not found");
  }

  if (method === "GET") {
    const project = await prisma.project.findUnique({ where: { id } });
    return project ? ok({ project }) : fail(404, "Not found");
  }
  if (method === "PUT") {
    const parsed = projectSchema.safeParse(req.body);
    if (!parsed.success) return fail(400, parsed.error.issues[0]?.message || "Invalid input");
    const slug = await uniqueSlug(parsed.data.slug || parsed.data.title, "project", id);
    const project = await prisma.project.update({
      where: { id },
      data: toProjectData(parsed.data, slug),
    });
    return ok({ project });
  }
  if (method === "DELETE") {
    await prisma.project.delete({ where: { id } });
    return ok();
  }
  return fail(404, "Not found");
}

function toPostData(d: PostInput, slug: string) {
  return {
    slug,
    title: d.title,
    excerpt: d.excerpt || null,
    content: d.content,
    featuredImage: d.featuredImage || null,
    featuredImageAlt: d.featuredImageAlt || null,
    author: d.author || "GMR Buildcon",
    status: d.status || "published",
    seoTitle: d.seoTitle || null,
    metaDescription: d.metaDescription || null,
    focusKeyword: d.focusKeyword || null,
    canonicalUrl: d.canonicalUrl || null,
    noindex: !!d.noindex,
  };
}

async function postsAdmin(req: ApiRequest, id: number | undefined, method: string) {
  if (id === undefined) {
    if (method === "GET") {
      const posts = await prisma.post.findMany({ orderBy: { publishedAt: "desc" } });
      return ok({ posts });
    }
    if (method === "POST") {
      const parsed = postSchema.safeParse(req.body);
      if (!parsed.success) return fail(400, parsed.error.issues[0]?.message || "Invalid input");
      const d = parsed.data;
      const slug = await uniqueSlug(d.slug || d.title, "post");
      const post = await prisma.post.create({
        data: {
          ...toPostData(d, slug),
          publishedAt: d.publishedAt ? new Date(d.publishedAt) : new Date(),
        },
      });
      return ok({ post });
    }
    return fail(404, "Not found");
  }

  if (method === "GET") {
    const post = await prisma.post.findUnique({ where: { id } });
    return post ? ok({ post }) : fail(404, "Not found");
  }
  if (method === "PUT") {
    const parsed = postSchema.safeParse(req.body);
    if (!parsed.success) return fail(400, parsed.error.issues[0]?.message || "Invalid input");
    const d = parsed.data;
    const slug = await uniqueSlug(d.slug || d.title, "post", id);
    const post = await prisma.post.update({
      where: { id },
      data: {
        ...toPostData(d, slug),
        ...(d.publishedAt ? { publishedAt: new Date(d.publishedAt) } : {}),
      },
    });
    return ok({ post });
  }
  if (method === "DELETE") {
    await prisma.post.delete({ where: { id } });
    return ok();
  }
  return fail(404, "Not found");
}
