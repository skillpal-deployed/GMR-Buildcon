import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Reveal from "@/components/Reveal";
import GoogleTagManager from "@/components/GoogleTagManager";
import CallBar from "@/components/CallBar";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <GoogleTagManager />
      <a className="skip-link screen-reader-text" href="#main">
        Skip to content
      </a>
      <div className="scroll-progress" aria-hidden="true" />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <CallBar />
      <Reveal />
    </>
  );
}
