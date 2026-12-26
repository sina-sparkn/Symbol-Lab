import { useConsentStore } from "@/store/consent";

export function Footer() {
  const openPrivacySettings = useConsentStore((s) => s.openSettings);

  return (
    <footer className="border-t border-[var(--line)] bg-[var(--surface)]">
      <div className="w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 pt-7 pb-10 sm:py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-sm text-[var(--muted)]">
        <a
          href="https://github.com/sina-sparkn"
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-2.5 text-[var(--ink)] sm:text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
        >
          <img
            src="/images/rounded-logo.svg"
            alt=""
            className="w-5 h-5 transition-transform duration-300 group-hover:rotate-90"
          />
          <span className="font-medium sm:font-normal">Built by Sina Zare</span>
        </a>

        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-xs sm:pr-16">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={openPrivacySettings}
              className="hover:text-[var(--ink)] underline underline-offset-4 decoration-[var(--line-strong)] transition-colors whitespace-nowrap"
            >
              Privacy &amp; storage
            </button>
            <span aria-hidden="true" className="text-[var(--line-strong)]">
              ·
            </span>
            <a
              href="https://www.apple.com/legal/sla/docs/xcode.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--ink)] underline underline-offset-4 decoration-[var(--line-strong)] transition-colors whitespace-nowrap"
            >
              Apple artwork license terms
            </a>
          </div>
          <span
            aria-hidden="true"
            className="hidden sm:inline text-[var(--line-strong)]"
          >
            ·
          </span>
          <span className="text-[11px] sm:text-xs text-[var(--muted-subtle)] whitespace-nowrap">
            Not affiliated with Apple Inc.
          </span>
        </div>
      </div>
    </footer>
  );
}
