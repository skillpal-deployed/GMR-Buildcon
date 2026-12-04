import Icon from "./Icon";
import { site } from "@/lib/config";
import { getInstagramPosts, type IgPost } from "@/lib/instagram";

function Card({ post, hidden }: { post: IgPost; hidden: boolean }) {
  const alt = post.caption ? post.caption.slice(0, 120) : "GMR Buildcon on Instagram";
  return (
    <li className="ig-card" aria-hidden={hidden || undefined}>
      <a
        href={`https://www.instagram.com/p/${post.code}/`}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={hidden ? -1 : undefined}
        aria-label={`Open Instagram post: ${alt}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={post.image}
          alt={hidden ? "" : alt}
          width={post.width}
          height={post.height}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
        {post.kind !== "image" ? (
          <span className="ig-card__kind" aria-hidden="true">
            <Icon name={post.kind === "video" ? "play" : "layers"} size={16} />
          </span>
        ) : null}
        <span className="ig-card__overlay">
          <Icon name="instagram" size={22} />
          {post.caption ? <span className="ig-card__caption">{post.caption}</span> : null}
        </span>
      </a>
    </li>
  );
}

// Homepage strip of the latest @gmr_buildcon_1 posts, gliding horizontally.
export default async function InstagramFeed() {
  const posts = await getInstagramPosts();
  if (!posts.length) return null;
  const loop = [...posts, ...posts]; // two copies → seamless -50% loop

  return (
    <section className="section ig-section" id="instagram" aria-labelledby="ig-title">
      <div className="container">
        <div className="ig-head reveal">
          <div>
            <span className="eyebrow">Follow our journey</span>
            <h2 className="h-lg" id="ig-title">
              Life at GMR, on Instagram
            </h2>
          </div>
          <a className="btn btn--outline ig-follow" href={site.instagram} target="_blank" rel="noopener noreferrer">
            <Icon name="instagram" size={18} /> @{site.instagramHandle}
          </a>
        </div>
      </div>

      <div
        className="ig-marquee reveal"
        style={{ "--ig-dur": `${Math.max(posts.length, 4) * 7}s` } as React.CSSProperties}
      >
        <ul className="ig-track">
          {loop.map((post, i) => (
            <Card key={`${post.code}-${i}`} post={post} hidden={i >= posts.length} />
          ))}
        </ul>
      </div>
    </section>
  );
}
