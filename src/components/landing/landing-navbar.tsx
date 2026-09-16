"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, MessageCircle, X } from "lucide-react";

import { AppLogo } from "@/components/shared/app-logo";
import { PWAInstallButton } from "@/components/pwa/pwa-install-button";
import { buttonVariants } from "@/components/ui/button";
import { LANDING_NAVIGATION } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function LandingNavbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function closeMenu() {
    setIsMenuOpen(false);
  }

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6 lg:px-8">
      <nav
        aria-label="Main navigation"
        className="mx-auto max-w-7xl rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 shadow-2xl shadow-black/20 backdrop-blur-2xl sm:px-6"
      >
        <div className="flex items-center justify-between">
          <AppLogo />

          <div className="hidden items-center gap-1 lg:flex">
            {LANDING_NAVIGATION.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            <PWAInstallButton />

            <Link
              href="/chat"
              className={buttonVariants({
                variant: "primary",
                size: "sm",
              })}
            >
              <MessageCircle className="size-4" />
              Start Chat
            </Link>
          </div>

          <button
            type="button"
            aria-label={
              isMenuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((current) => !current)}
            className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white transition hover:bg-white/10 lg:hidden"
          >
            {isMenuOpen ? (
              <X className="size-5" />
            ) : (
              <Menu className="size-5" />
            )}
          </button>
        </div>

        <div
          className={cn(
            "grid transition-all duration-300 lg:hidden",
            isMenuOpen
              ? "grid-rows-[1fr] pt-4 opacity-100"
              : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="overflow-hidden">
            <div className="flex flex-col gap-2 border-t border-white/10 pt-4">
              {LANDING_NAVIGATION.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeMenu}
                  className="rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
                >
                  {item.label}
                </Link>
              ))}

              <PWAInstallButton variant="mobile" />

              <Link
                href="/chat"
                onClick={closeMenu}
                className={cn(
                  buttonVariants({
                    variant: "primary",
                    size: "md",
                  }),
                  "mt-2 w-full",
                )}
              >
                <MessageCircle className="size-4" />
                Start Chat
              </Link>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}