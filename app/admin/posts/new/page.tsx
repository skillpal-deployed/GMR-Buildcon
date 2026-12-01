import { requireSession } from "@/lib/session";
import PostForm from "@/components/admin/PostForm";

export const dynamic = "force-dynamic";

export default async function NewPostPage() {
  await requireSession();
  return (
    <>
      <h1 className="a-h1">Add new post</h1>
      <p className="a-sub">Write in the editor, then use the SEO box below it to get the score green.</p>
      <PostForm />
    </>
  );
}
