import { notFound } from "next/navigation";
import { requireSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { renderContentHtml } from "@/lib/format";
import PostForm, { type PostFormValues } from "@/components/admin/PostForm";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
};

export default async function EditPostPage({ params, searchParams }: Props) {
  await requireSession();
  const { id } = await params;
  const { saved } = await searchParams;
  const postId = Number(id);
  if (!Number.isInteger(postId)) notFound();
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) notFound();

  const initial: Partial<PostFormValues> = {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt || "",
    // Older (imported) posts may be plain text — convert to paragraphs for the editor.
    content: renderContentHtml(post.content),
    featuredImage: post.featuredImage || "",
    featuredImageAlt: post.featuredImageAlt || "",
    author: post.author,
    status: post.status === "draft" ? "draft" : "published",
    publishedAt: post.publishedAt.toISOString().slice(0, 10),
    seoTitle: post.seoTitle || "",
    metaDescription: post.metaDescription || "",
    focusKeyword: post.focusKeyword || "",
    canonicalUrl: post.canonicalUrl || "",
    noindex: post.noindex,
  };

  const notice = saved === "published" ? "Post published." : saved === "draft" ? "Draft saved." : undefined;

  return (
    <>
      <h1 className="a-h1">Edit post</h1>
      <p className="a-sub">Write in the editor, then use the SEO box below it to get the score green.</p>
      <PostForm key={post.id} initial={initial} postId={post.id} notice={notice} />
    </>
  );
}
