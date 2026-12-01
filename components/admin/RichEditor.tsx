"use client";

import { useState } from "react";
import { useEditor, useEditorState, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { Placeholder } from "@tiptap/extension-placeholder";
import { htmlToText, wordCount } from "@/lib/seo";
import { uploadImage } from "@/lib/upload-image";

// WordPress-like editor: Visual (rich text) and HTML tabs. Outputs HTML.

const ICONS: Record<string, string> = {
  bold: '<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>',
  italic: '<line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/>',
  underline: '<path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/>',
  strike: '<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" x2="20" y1="12" y2="12"/>',
  bullet: '<path d="M3 12h.01M3 18h.01M3 6h.01M8 12h13M8 18h13M8 6h13"/>',
  ordered: '<path d="M10 12h11M10 18h11M10 6h11M4 10h2M4 6h1v4M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
  quote: '<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  unlink: '<path d="m18.84 12.25 1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="m5.17 11.75-1.71 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71"/><path d="M8 2v3M2 8h3M16 19v3M19 16h3"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  alignLeft: '<path d="M15 12H3M17 18H3M21 6H3"/>',
  alignCenter: '<path d="M17 12H7M19 18H5M21 6H3"/>',
  alignRight: '<path d="M21 12H9M21 18H7M21 6H3"/>',
  hr: '<path d="M5 12h14"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
  redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/>',
};

function Btn({
  icon,
  title,
  active,
  disabled,
  onClick,
}: {
  icon: string;
  title: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={"a-tb-btn" + (active ? " is-active" : "")}
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} // keep the editor selection
      onClick={onClick}
    >
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: ICONS[icon] }}
      />
    </button>
  );
}

type Dialog =
  | { kind: "link"; url: string; newTab: boolean }
  | { kind: "image"; url: string; alt: string; editing: boolean }
  | null;

export default function RichEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const [mode, setMode] = useState<"visual" | "html">("visual");
  const [html, setHtml] = useState(value);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [dialogError, setDialogError] = useState("");
  const [uploading, setUploading] = useState(false);

  async function onImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || dialog?.kind !== "image") return;
    setUploading(true);
    setDialogError("");
    try {
      const url = await uploadImage(file);
      setDialog((d) => (d?.kind === "image" ? { ...d, url } : d));
    } catch (err) {
      setDialogError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] }, // H1 is the post title
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          // No blanket target/nofollow — internal links should pass SEO value.
          HTMLAttributes: { target: null, rel: null },
        },
      }),
      Image.configure({ HTMLAttributes: { loading: "lazy" } }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: "Start writing your post…" }),
    ],
    content: value,
    editorProps: { attributes: { class: "a-prose" } },
    onUpdate: ({ editor: e }) => {
      const next = e.isEmpty ? "" : e.getHTML();
      setHtml(next);
      onChange(next);
    },
  });

  const s = useEditorState({
    editor,
    selector: ({ editor: e }: { editor: Editor | null }) =>
      e
        ? {
            block: e.isActive("heading", { level: 2 })
              ? "h2"
              : e.isActive("heading", { level: 3 })
                ? "h3"
                : e.isActive("heading", { level: 4 })
                  ? "h4"
                  : "p",
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            underline: e.isActive("underline"),
            strike: e.isActive("strike"),
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            quote: e.isActive("blockquote"),
            link: e.isActive("link"),
            image: e.isActive("image"),
            left: e.isActive({ textAlign: "left" }),
            center: e.isActive({ textAlign: "center" }),
            right: e.isActive({ textAlign: "right" }),
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
          }
        : null,
  });

  function switchMode(next: "visual" | "html") {
    if (next === mode || !editor) return;
    if (next === "visual") {
      editor.commands.setContent(html || "");
      const normalized = editor.isEmpty ? "" : editor.getHTML();
      setHtml(normalized);
      onChange(normalized);
    } else {
      setHtml(editor.isEmpty ? "" : editor.getHTML());
    }
    setDialog(null);
    setMode(next);
  }

  function setBlock(v: string) {
    if (!editor) return;
    const chain = editor.chain().focus();
    if (v === "p") chain.setParagraph().run();
    else chain.setHeading({ level: Number(v.slice(1)) as 2 | 3 | 4 }).run();
  }

  function openLink() {
    if (!editor) return;
    const href = (editor.getAttributes("link").href as string) || "";
    const target = editor.getAttributes("link").target as string | undefined;
    setDialogError("");
    setDialog({ kind: "link", url: href, newTab: target === "_blank" });
  }

  function applyLink() {
    if (!editor || dialog?.kind !== "link") return;
    const url = dialog.url.trim();
    const attrs = {
      href: url,
      target: dialog.newTab ? "_blank" : null,
      rel: dialog.newTab ? "noopener noreferrer" : null,
    };
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!url) chain.unsetLink().run();
    else if (editor.state.selection.empty && !editor.isActive("link"))
      // Nothing selected: insert the URL itself as the link text (like WordPress).
      chain
        .insertContent({ type: "text", text: url, marks: [{ type: "link", attrs }] })
        .unsetMark("link")
        .insertContent(" ")
        .run();
    else chain.setLink(attrs).run();
    setDialog(null);
  }

  function openImage() {
    if (!editor) return;
    const editing = editor.isActive("image");
    const attrs = editing ? editor.getAttributes("image") : {};
    setDialogError("");
    setDialog({
      kind: "image",
      url: (attrs.src as string) || "",
      alt: (attrs.alt as string) || "",
      editing,
    });
  }

  function applyImage() {
    if (!editor || dialog?.kind !== "image") return;
    const url = dialog.url.trim();
    const alt = dialog.alt.trim();
    if (!url) return setDialogError("Paste the image URL.");
    if (!alt) return setDialogError("Alt text is required — describe the image (good for SEO & accessibility).");
    if (dialog.editing) editor.chain().focus().updateAttributes("image", { src: url, alt }).run();
    else editor.chain().focus().setImage({ src: url, alt }).run();
    setDialog(null);
  }

  const words = wordCount(htmlToText(html));
  const busy = !editor;

  return (
    <div className="a-editor">
      <div className="a-editor__tabs">
        <button
          type="button"
          className={"a-editor__tab" + (mode === "visual" ? " is-active" : "")}
          onClick={() => switchMode("visual")}
        >
          Visual
        </button>
        <button
          type="button"
          className={"a-editor__tab" + (mode === "html" ? " is-active" : "")}
          onClick={() => switchMode("html")}
        >
          HTML
        </button>
      </div>

      {mode === "visual" && (
        <div className="a-editor__toolbar" role="toolbar" aria-label="Formatting">
          <select
            className="a-tb-select"
            value={s?.block || "p"}
            onChange={(e) => setBlock(e.target.value)}
            disabled={busy}
            aria-label="Text style"
          >
            <option value="p">Paragraph</option>
            <option value="h2">Heading 2</option>
            <option value="h3">Heading 3</option>
            <option value="h4">Heading 4</option>
          </select>
          <span className="a-tb-sep" />
          <Btn icon="bold" title="Bold (Ctrl+B)" active={s?.bold} disabled={busy} onClick={() => editor!.chain().focus().toggleBold().run()} />
          <Btn icon="italic" title="Italic (Ctrl+I)" active={s?.italic} disabled={busy} onClick={() => editor!.chain().focus().toggleItalic().run()} />
          <Btn icon="underline" title="Underline (Ctrl+U)" active={s?.underline} disabled={busy} onClick={() => editor!.chain().focus().toggleUnderline().run()} />
          <Btn icon="strike" title="Strikethrough" active={s?.strike} disabled={busy} onClick={() => editor!.chain().focus().toggleStrike().run()} />
          <span className="a-tb-sep" />
          <Btn icon="bullet" title="Bulleted list" active={s?.bullet} disabled={busy} onClick={() => editor!.chain().focus().toggleBulletList().run()} />
          <Btn icon="ordered" title="Numbered list" active={s?.ordered} disabled={busy} onClick={() => editor!.chain().focus().toggleOrderedList().run()} />
          <Btn icon="quote" title="Quote" active={s?.quote} disabled={busy} onClick={() => editor!.chain().focus().toggleBlockquote().run()} />
          <span className="a-tb-sep" />
          <Btn icon="alignLeft" title="Align left" active={s?.left} disabled={busy} onClick={() => editor!.chain().focus().setTextAlign("left").run()} />
          <Btn icon="alignCenter" title="Align center" active={s?.center} disabled={busy} onClick={() => editor!.chain().focus().setTextAlign("center").run()} />
          <Btn icon="alignRight" title="Align right" active={s?.right} disabled={busy} onClick={() => editor!.chain().focus().setTextAlign("right").run()} />
          <span className="a-tb-sep" />
          <Btn icon="link" title="Insert / edit link" active={s?.link} disabled={busy} onClick={openLink} />
          <Btn icon="unlink" title="Remove link" disabled={busy || !s?.link} onClick={() => editor!.chain().focus().extendMarkRange("link").unsetLink().run()} />
          <Btn icon="image" title={s?.image ? "Edit image" : "Insert image"} active={s?.image} disabled={busy} onClick={openImage} />
          <Btn icon="hr" title="Horizontal line" disabled={busy} onClick={() => editor!.chain().focus().setHorizontalRule().run()} />
          <span className="a-tb-sep" />
          <Btn icon="undo" title="Undo (Ctrl+Z)" disabled={busy || !s?.canUndo} onClick={() => editor!.chain().focus().undo().run()} />
          <Btn icon="redo" title="Redo (Ctrl+Y)" disabled={busy || !s?.canRedo} onClick={() => editor!.chain().focus().redo().run()} />
        </div>
      )}

      {dialog?.kind === "link" && (
        <div className="a-editor__dialog">
          <input
            type="text"
            autoFocus
            placeholder="Paste a URL, e.g. /projects/redwood-utopia or https://…"
            value={dialog.url}
            onChange={(e) => setDialog({ ...dialog, url: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyLink())}
          />
          <label className="a-editor__check">
            <input
              type="checkbox"
              checked={dialog.newTab}
              onChange={(e) => setDialog({ ...dialog, newTab: e.target.checked })}
            />
            Open in new tab
          </label>
          <button type="button" className="a-btn a-btn--sm" onClick={applyLink}>
            {dialog.url.trim() ? "Apply" : "Remove link"}
          </button>
          <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => setDialog(null)}>
            Cancel
          </button>
          <span className="a-editor__hint">Tip: select some text first, then add the link.</span>
        </div>
      )}

      {dialog?.kind === "image" && (
        <div className="a-editor__dialog">
          <input
            type="text"
            autoFocus
            placeholder="Image URL (https://…) or click Upload"
            value={dialog.url}
            onChange={(e) => setDialog({ ...dialog, url: e.target.value })}
          />
          <label className="a-btn a-btn--ghost a-btn--sm" style={{ cursor: "pointer" }}>
            {uploading ? "Uploading…" : "Upload"}
            <input type="file" accept="image/*" onChange={onImageFile} style={{ display: "none" }} />
          </label>
          <input
            type="text"
            placeholder="Alt text — describe the image, e.g. “3 BHK living room at Redwood Utopia”"
            value={dialog.alt}
            onChange={(e) => setDialog({ ...dialog, alt: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyImage())}
          />
          <button type="button" className="a-btn a-btn--sm" onClick={applyImage}>
            {dialog.editing ? "Update image" : "Insert image"}
          </button>
          <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => setDialog(null)}>
            Cancel
          </button>
          {dialogError && <span className="a-editor__error">{dialogError}</span>}
        </div>
      )}

      {mode === "visual" ? (
        <EditorContent editor={editor} />
      ) : (
        <textarea
          className="a-editor__html"
          value={html}
          spellCheck={false}
          onChange={(e) => {
            setHtml(e.target.value);
            onChange(e.target.value);
          }}
        />
      )}

      <div className="a-editor__footer">Word count: {words}</div>
    </div>
  );
}
