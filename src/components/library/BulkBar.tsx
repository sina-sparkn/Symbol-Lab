import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { MAX_BULK_EXPORT_COUNT } from "@/constants/symbols";
import { SfIcon } from "@/components/ui/SfIcon";
import type { SymbolCollection } from "@/store/library";

gsap.registerPlugin(useGSAP);

type BulkBarProps = {
  isOpen: boolean;
  selectedCount: number;
  visibleCount: number;
  collections: SymbolCollection[];
  exporting: boolean;
  onSelectVisible: () => void;
  onCopyNames: () => void;
  onExportZip: () => void;
  onAddToCollection: (collectionId: string) => void;
  onDone: () => void;
};

export function BulkBar({
  isOpen,
  selectedCount,
  visibleCount,
  collections,
  exporting,
  onSelectVisible,
  onCopyNames,
  onExportZip,
  onAddToCollection,
  onDone,
}: BulkBarProps) {
  const [rendered, setRendered] = useState(isOpen);
  const barRef = useRef<HTMLDivElement | null>(null);
  const badgeRef = useRef<HTMLSpanElement | null>(null);
  const prevCountRef = useRef(selectedCount);

  useEffect(() => {
    if (isOpen) setRendered(true);
  }, [isOpen]);

  // Smooth springy enter & exit animation
  useGSAP(
    () => {
      const el = barRef.current;
      if (!el || !rendered) return;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      gsap.killTweensOf(el);
      if (isOpen) {
        if (reduceMotion) {
          gsap.set(el, { autoAlpha: 1, y: 0, scale: 1 });
        } else {
          gsap.fromTo(
            el,
            { autoAlpha: 0, y: 22, scale: 0.96 },
            {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: 0.38,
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
          y: 16,
          scale: 0.96,
          duration: 0.22,
          ease: "power2.in",
          onComplete: () => setRendered(false),
        });
      }
    },
    { dependencies: [isOpen, rendered], scope: barRef }
  );

  // Subtle tactile pop on the count badge when selection changes
  useEffect(() => {
    const badge = badgeRef.current;
    if (prevCountRef.current === selectedCount) return;
    prevCountRef.current = selectedCount;
    if (!badge || !isOpen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      badge,
      { scale: 0.82 },
      { scale: 1, duration: 0.28, ease: "back.out(2.4)", overwrite: "auto" }
    );
  }, [selectedCount, isOpen]);

  if (!rendered) return null;

  const hasSelection = selectedCount > 0;
  const remaining = Math.max(0, MAX_BULK_EXPORT_COUNT - selectedCount);
  const canSelectMore = visibleCount > 0 && remaining > 0;
  const fillPct = Math.min(100, (selectedCount / MAX_BULK_EXPORT_COUNT) * 100);

  return (
    <div
      role="region"
      aria-label="Bulk selection actions"
      className="fixed inset-x-0 bottom-4 sm:bottom-5 z-40 flex justify-center px-3 sm:px-4 pointer-events-none"
    >
      <div
        ref={barRef}
        className="pointer-events-auto relative w-full max-w-[420px] sm:w-auto sm:max-w-none overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--surface)] shadow-[0_24px_60px_-18px_rgba(0,0,0,0.45)] opacity-0"
      >
        {/* Subtle progress rail showing count against the 25-symbol ZIP cap */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-[var(--line)]"
        >
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-300 ease-out"
            style={{ width: `${fillPct}%` }}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-2 p-2.5 sm:px-3 sm:py-2">
          {/* Status row */}
          <div className="flex items-center justify-between gap-2.5 min-w-0">
            <div className="flex items-center gap-2 min-w-0 pl-0.5">
              <span
                ref={badgeRef}
                className={`inline-flex items-center justify-center min-w-[26px] h-[26px] px-1.5 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                  hasSelection
                    ? "bg-[var(--accent)] text-[var(--ink-inverse)]"
                    : "bg-[var(--paper)] border border-[var(--line)] text-[var(--muted)]"
                }`}
              >
                {selectedCount}
              </span>
              <div className="flex items-baseline gap-1.5 min-w-0">
                <span className="text-xs font-semibold text-[var(--ink)] whitespace-nowrap">
                  {hasSelection ? "selected" : "Tap symbols to select"}
                </span>
                <span
                  title={`Maximum ${MAX_BULK_EXPORT_COUNT} symbols per ZIP archive`}
                  className="text-[11px] font-medium text-[var(--muted)] tabular-nums whitespace-nowrap"
                >
                  / {MAX_BULK_EXPORT_COUNT}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:hidden shrink-0">
              <button
                type="button"
                onClick={onDone}
                aria-label="Exit selection mode"
                title="Done"
                className="w-8 h-8 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--line-strong)] flex items-center justify-center transition-colors"
              >
                <SfIcon name="xmark" size={11} />
              </button>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="hidden sm:block w-px h-5 bg-[var(--line)] mx-0.5 shrink-0"
          />

          {/* Actions row */}
          <div className="flex items-center gap-1.5 sm:gap-1.5">
            {!hasSelection && canSelectMore && (
              <button
                type="button"
                onClick={onSelectVisible}
                className="flex-1 sm:flex-none h-9 px-3 rounded-xl border border-[var(--line)] bg-[var(--paper)] text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] transition-colors whitespace-nowrap"
              >
                Select {Math.min(visibleCount, remaining)}
              </button>
            )}

            {hasSelection && (
              <>
                <button
                  type="button"
                  onClick={onCopyNames}
                  className="flex-1 sm:flex-none h-9 px-3 rounded-xl border border-[var(--line)] bg-[var(--paper)] text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <SfIcon name="docOnDoc" size={12} />
                  Copy names
                </button>

                {collections.length > 0 && (
                  <select
                    aria-label="Add selected symbols to collection"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        onAddToCollection(e.target.value);
                        e.target.value = "";
                      }
                    }}
                    className="h-9 max-w-[140px] px-2.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] text-xs font-medium text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="" disabled>
                      Collect…
                    </option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  disabled={exporting}
                  onClick={onExportZip}
                  className="flex-1 sm:flex-none h-9 px-3.5 rounded-xl bg-[var(--accent)] text-[var(--ink-inverse)] text-xs font-semibold hover:bg-[var(--accent-hover)] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {exporting ? "Zipping…" : "Export ZIP"}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onDone}
              aria-label="Exit selection mode"
              title="Done"
              className="hidden sm:inline-flex w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--paper)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--line-strong)] items-center justify-center transition-colors shrink-0"
            >
              <SfIcon name="xmark" size={11} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
