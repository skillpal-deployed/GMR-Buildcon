import Icon from "./Icon";
import ShortsReel from "./ShortsReel";
import { site } from "@/lib/config";
import { getShorts } from "@/lib/youtube";

// Homepage "Reels" band: latest YouTube Shorts, gliding the opposite way to the Instagram strip.
export default async function YouTubeShorts() {
  const shorts = await getShorts();
  if (!shorts.length) return null;

  return (
    <section className="section section--cream yt-section" id="reels" aria-labelledby="yt-title">
      <div className="container">
        <div className="ig-head reveal">
          <div>
            <span className="eyebrow">Reels &amp; walkthroughs</span>
            <h2 className="h-lg" id="yt-title">
              See it in motion
            </h2>
          </div>
          <a className="btn btn--outline ig-follow" href={site.youtube} target="_blank" rel="noopener noreferrer">
            <Icon name="youtube" size={18} /> Subscribe on YouTube
          </a>
        </div>
      </div>
      <ShortsReel shorts={shorts} />
    </section>
  );
}
