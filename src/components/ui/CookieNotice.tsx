import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { SfIcon } from "@/components/ui/SfIcon";
import { useConsentStore } from "@/store/consent";

gsap.registerPlugin(useGSAP);

export function CookieNotice() {
  const decided = useConsentStore((s) => s.decided);
  const reopened = useConsentStore((s) => s.reopened);
  const savedPreferences = useConsentStore((s) => s.preferences);
  const savedCache = useConsentStore((s) => s.cache);
  const acceptAll = useConsentStore((s) => s.acceptAll);
  const essentialOnly = useConsentStore((s) => s.essentialOnly);
  const saveChoices = useConsentStore((s) => s.saveChoices);
  const dismissSettings = useConsentStore((s) => s.dismissSettings);

  const shouldShow = !decided || reopened;
  const [rendered, setRendered] = useState(shouldShow);
  const [expanded, setExpanded] = useState(reopened);
  const [draftPreferences, setDraftPreferences] = useState(savedPreferences);
  const [draftCache, setDraftCache] = useState(savedCache);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (shouldShow) {
      setDraftPreferences(savedPreferences);
      setDraftCache(savedCache);
      if (reopened) setExpanded(true);
      setRendered(true);
    }
  }, [shouldShow, reopened, savedPreferences, savedCache]);

  useGSAP(
    () => {
      const el = cardRef.current;
      if (!el || !rendered) return;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (shouldShow) {
        if (reduceMotion) {
          gsap.set(el, { autoAlpha: 1, y: 0, scale: 1 });
        } else {
          gsap.fromTo(
            el,
            { autoAlpha: 0, y: 18, scale: 0.98 },
            {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: 0.42,
              delay: reopened ? 0 : 0.65,
              ease: "power3.out",
              clearProps: "transform",
            }
          );
        }
      } else if (reduceMotion) {
        setRendered(false);
      } else {
        gsap.to(el, {
          autoAlpha: 0,
          y: 14,
          scale: 0.98,
          duration: 0.26,
          ease: "power2.in",
          onComplete: () => setRendered(false),
        });
      }
    },
    { dependencies: [shouldShow, rendered, reopened], scope: cardRef }
  );

  if (!rendered) return null;

  return (
    <div
      ref={cardRef}
      role="region"
      aria-label="Privacy and storage choices"
      className="group fixed bottom-4 left-4 right-4 sm:right-auto sm:bottom-5 sm:left-5 sm:w-[392px] z-40 rounded-2xl border border-[var(--line-strong)] bg-[var(--surface)] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.24)] p-4 sm:p-5 text-[var(--ink)] opacity-0"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/images/matcha-cookie.webp"
            alt=""
            width={38}
            height={36}
            className="w-9 h-9 object-contain shrink-0 drop-shadow-[0_3px_8px_rgba(0,0,0,0.18)] transition-transform duration-300 group-hover:rotate-12"
          />
          <h2 className="text-sm font-semibold tracking-[-0.015em] leading-snug">
            Privacy &amp; storage
          </h2>
        </div>

        {reopened && (
          <button
            type="button"
            onClick={dismissSettings}
            aria-label="Close privacy settings"
            className="w-7 h-7 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--paper)] flex items-center justify-center transition-colors shrink-0"
          >
            <SfIcon name="xmark" size={11} />
          </button>
        )}
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-[var(--muted)]">
        Symbol Lab sets <strong className="font-semibold text-[var(--ink)]">no tracking cookies</strong>.
        Optional local storage remembers your theme, tint, recent searches, and
        icon cache.
      </p>

      {expanded && (
        <div className="mt-3.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] divide-y divide-[var(--line)] text-xs">
          <div className="px-3 py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-medium text-[var(--ink)]">Essential</div>
              <div className="text-[11px] text-[var(--muted)]">
                Privacy choice &amp; saved library
              </div>
            </div>
            <span className="text-[11px] font-medium text-[var(--accent)] shrink-0">
              Always on
            </span>
          </div>

          <div className="px-3 py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div
                id="consent-preferences-label"
                className="font-medium text-[var(--ink)]"
              >
                Preferences &amp; history
              </div>
              <div className="text-[11px] text-[var(--muted)]">
                Theme, tint color (24h), recent searches
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draftPreferences}
              aria-labelledby="consent-preferences-label"
              onClick={() => setDraftPreferences((v) => !v)}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                draftPreferences ? "bg-[var(--accent)]" : "bg-[var(--line-strong)]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  draftPreferences ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="px-3 py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div
                id="consent-cache-label"
                className="font-medium text-[var(--ink)]"
              >
                Icon cache
              </div>
              <div className="text-[11px] text-[var(--muted)]">
                Faster repeat loading in this browser
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draftCache}
              aria-labelledby="consent-cache-label"
              onClick={() => setDraftCache((v) => !v)}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                draftCache ? "bg-[var(--accent)]" : "bg-[var(--line-strong)]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  draftCache ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {expanded ? (
          <>
            <button
              type="button"
              onClick={() =>
                saveChoices({
                  preferences: draftPreferences,
                  cache: draftCache,
                })
              }
              className="flex-1 h-9 px-3.5 rounded-xl bg-[var(--accent)] text-[var(--ink-inverse)] text-xs font-semibold hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
            >
              Save choices
            </button>
            <button
              type="button"
              onClick={essentialOnly}
              className="h-9 px-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] text-xs font-medium hover:text-[var(--ink)] hover:border-[var(--line-strong)] transition-colors whitespace-nowrap"
            >
              Essential only
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={acceptAll}
              className="flex-1 h-9 px-3.5 rounded-xl bg-[var(--accent)] text-[var(--ink-inverse)] text-xs font-semibold hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
            >
              Allow all
            </button>
            <button
              type="button"
              onClick={essentialOnly}
              className="flex-1 h-9 px-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-xs font-medium hover:border-[var(--line-strong)] transition-colors whitespace-nowrap"
            >
              Essential only
            </button>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="h-9 px-2.5 rounded-xl text-[var(--muted)] text-xs font-medium hover:text-[var(--ink)] transition-colors whitespace-nowrap"
            >
              Customize
            </button>
          </>
        )}
      </div>
    </div>
  );
}
