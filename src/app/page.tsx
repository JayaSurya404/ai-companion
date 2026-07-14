import { FeaturesSection } from "@/components/landing/features-section";
import { HeroSection } from "@/components/landing/hero-section";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { AppLogo } from "@/components/shared/app-logo";

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="site-grid-background pointer-events-none absolute inset-0" />

      <LandingNavbar />

      <main className="relative">
        <HeroSection />

        <FeaturesSection />
      </main>

      <footer className="relative border-t border-white/10 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
          <AppLogo />

          <p className="text-sm text-slate-500">
            Personal multimodal AI companion built with Next.js, OpenAI and
            MongoDB.
          </p>
        </div>
      </footer>
    </div>
  );
}