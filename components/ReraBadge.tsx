import Icon from "./Icon";

export const RERA_SITE = "https://rera.rajasthan.gov.in/";

// "RERA No. RAJ/P/… · rera.rajasthan.gov.in" pill shown wherever a project is promoted.
export default function ReraBadge({ rera, className = "" }: { rera: string; className?: string }) {
  return (
    <p className={`rera-badge ${className}`.trim()}>
      <Icon name="shield" size={16} /> RERA No. <strong>{rera}</strong>
      <span className="rera-badge__sep">·</span>
      <a href={RERA_SITE} target="_blank" rel="noopener noreferrer">
        rera.rajasthan.gov.in
      </a>
    </p>
  );
}
