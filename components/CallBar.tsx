import Icon from "./Icon";
import { site } from "@/lib/config";

// Sticky "call for enquiry" banner pinned to the bottom of every public page.
export default function CallBar() {
  return (
    <aside className="call-bar" aria-label="Call for enquiry">
      <div className="container container--wide call-bar__inner">
        <p className="call-bar__text">
          <span className="call-bar__pulse" aria-hidden="true" />
          <strong>Enquire about Redwood Utopia</strong>
          <span className="call-bar__sub"> — talk to our team today</span>
        </p>
        <a className="call-bar__btn" href={`tel:${site.phoneLink}`}>
          <Icon name="phone" size={18} />
          <span>
            <span className="call-bar__label">Call for Enquiry · </span>
            {site.phone}
          </span>
        </a>
      </div>
    </aside>
  );
}
