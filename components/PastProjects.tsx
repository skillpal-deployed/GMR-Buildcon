import Link from "next/link";
import Icon from "./Icon";
import { getProjectsByStatus, asStrings } from "@/lib/data";
import { hasImage } from "@/lib/images";

// Homepage showcase of completed projects. Renders nothing until a project
// is marked "Completed" in the dashboard.
export default async function PastProjects() {
  const projects = await getProjectsByStatus("COMPLETED").catch(() => []);
  if (projects.length === 0) return null;

  return (
    <section className="section section--cream past" id="past-projects" aria-labelledby="past-title">
      <div className="container container--wide">
        <div className="past__head">
          <div className="reveal">
            <span className="eyebrow">Past projects</span>
            <h2 className="h-lg" id="past-title">
              Homes we&apos;ve delivered
            </h2>
          </div>
          <div className="past__intro reveal" data-delay="1">
            <p className="lead">
              A look at the communities we&apos;ve completed across Jaipur.
            </p>
            <Link className="past__all" href="/projects#completed">
              All projects <Icon name="arrow" size={15} />
            </Link>
          </div>
        </div>

        <div className="past__list">
          {projects.map((p, i) => {
            const thumbs = asStrings(p.gallery)
              .filter((u) => u !== p.heroImage)
              .slice(0, 4);
            const facts = [p.config, p.ptype].filter(Boolean) as string[];
            return (
              <article className={`past-card${i % 2 ? " past-card--flip" : ""}`} key={p.id}>
                <Link
                  className="past-card__media reveal reveal--media"
                  href={`/projects/${p.slug}`}
                  aria-label={`View ${p.title}`}
                  tabIndex={-1}
                >
                  <div className="framed">
                    {hasImage(p.heroImage) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.heroImage as string} alt={p.title} loading="lazy" />
                    ) : null}
                  </div>
                  <span className="status-pill status-pill--completed">Completed</span>
                  <span className="past-card__index" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </Link>

                <div className="past-card__body reveal" data-delay="1">
                  {p.location ? (
                    <span className="past-card__loc">
                      <Icon name="pin" size={15} /> {p.location}
                    </span>
                  ) : null}
                  <h3 className="past-card__title">{p.title}</h3>
                  {p.excerpt ? <p className="past-card__excerpt">{p.excerpt}</p> : null}

                  {facts.length > 0 ? (
                    <ul className="past-card__facts">
                      {facts.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  ) : null}

                  {thumbs.length > 0 ? (
                    <div className="past-card__thumbs" aria-hidden="true">
                      {thumbs.map((u) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={u} src={u} alt="" loading="lazy" />
                      ))}
                    </div>
                  ) : null}

                  <div className="past-card__actions">
                    <Link className="btn btn--gold" href={`/projects/${p.slug}`}>
                      View project <Icon name="arrow" size={16} />
                    </Link>
                    {p.brochure ? (
                      <a
                        className="btn btn--outline"
                        href={p.brochure}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Brochure <Icon name="download" size={16} />
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
