import Icon from "./Icon";
import { RERA_SITE } from "./ReraBadge";

// Informational-purposes disclaimer shown under project content.
export default function ProjectDisclaimer({ rera }: { rera?: string | null }) {
  return (
    <aside className="project-disclaimer" aria-label="Disclaimer">
      <Icon name="info" size={18} />
      <p>
        <strong>Disclaimer:</strong> The information, images, floor plans and specifications on this
        page are for general informational purposes only and do not constitute an offer or contract.
        Details may vary and are subject to change without notice. Please verify all project details
        {rera ? (
          <>
            , including RERA registration <strong>{rera}</strong>,
          </>
        ) : null}{" "}
        on the official Rajasthan RERA website{" "}
        <a href={RERA_SITE} target="_blank" rel="noopener noreferrer">
          rera.rajasthan.gov.in
        </a>{" "}
        before making any decision.
      </p>
    </aside>
  );
}
