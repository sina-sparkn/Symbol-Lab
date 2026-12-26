import { useCallback, useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { SymbolIcon } from "@/types/symbol";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function useHeroMotion({
  rootRef,
  specimenCardRef,
  specimenGlyphRef,
  gridRef,
  loading,
  visibleIcons,
}: {
  rootRef: React.RefObject<HTMLDivElement>;
  specimenCardRef: React.RefObject<HTMLDivElement>;
  specimenGlyphRef: React.RefObject<HTMLDivElement>;
  gridRef: React.RefObject<HTMLDivElement>;
  loading: boolean;
  visibleIcons: SymbolIcon[];
}) {
  const revealObserverRef = useRef<IntersectionObserver | null>(null);
  const pendingRevealRef = useRef<Set<HTMLElement>>(new Set());

  const clearCardBatches = useCallback(() => {
    revealObserverRef.current?.disconnect();
    revealObserverRef.current = null;
    pendingRevealRef.current.clear();
  }, []);

  useEffect(() => {
    return () => clearCardBatches();
  }, [clearCardBatches]);

  // Refresh ScrollTrigger when rendered count changes
  useEffect(() => {
    const id = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(id);
  }, [visibleIcons.length, loading]);

  // Smooth card reveal using IntersectionObserver so fast scrolls & jumps never leave invisible gaps
  useEffect(() => {
    if (loading || visibleIcons.length === 0 || !gridRef.current) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const unqueued = Array.from(
      gridRef.current.querySelectorAll<HTMLElement>(
        ".symbol-card:not([data-reveal-queued])"
      )
    );
    if (unqueued.length === 0) return;
    unqueued.forEach((el) => el.setAttribute("data-reveal-queued", "true"));

    if (reduceMotion) {
      gsap.set(unqueued, { autoAlpha: 1, y: 0, scale: 1 });
      return;
    }

    const revealElements = (els: Element[]) => {
      if (els.length === 0) return;
      els.forEach((el) => el.setAttribute("data-revealed", "true"));
      gsap.to(els, {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        duration: 0.42,
        stagger: { each: 0.022, from: "start" },
        ease: "power3.out",
        force3D: true,
        overwrite: "auto",
        clearProps: "transform,opacity,visibility",
      });
    };

    const vh = window.innerHeight;
    const aboveOrVisible: HTMLElement[] = [];
    const below: HTMLElement[] = [];

    for (const el of unqueued) {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh + 120) {
        aboveOrVisible.push(el);
      } else {
        below.push(el);
      }
    }

    // Never hide cards already above or inside the viewport
    const scrolledPast = aboveOrVisible.filter(
      (el) => el.getBoundingClientRect().bottom <= 0
    );
    const inView = aboveOrVisible.filter(
      (el) => el.getBoundingClientRect().bottom > 0
    );

    if (scrolledPast.length > 0) {
      scrolledPast.forEach((el) => el.setAttribute("data-revealed", "true"));
      gsap.set(scrolledPast, { clearProps: "transform,opacity,visibility" });
    }
    if (inView.length > 0) {
      gsap.set(inView, { autoAlpha: 0, y: 16, scale: 0.97 });
      revealElements(inView);
    }

    if (below.length === 0) return;
    gsap.set(below, { autoAlpha: 0, y: 16, scale: 0.97 });

    if (!revealObserverRef.current) {
      revealObserverRef.current = new IntersectionObserver(
        (entries, observer) => {
          const toReveal: Element[] = [];
          for (const entry of entries) {
            if (
              entry.isIntersecting ||
              entry.boundingClientRect.top < window.innerHeight + 140
            ) {
              toReveal.push(entry.target);
              pendingRevealRef.current.delete(entry.target as HTMLElement);
              observer.unobserve(entry.target);
            }
          }
          revealElements(toReveal);
        },
        { rootMargin: "0px 0px 140px 0px" }
      );
    }

    for (const el of below) {
      pendingRevealRef.current.add(el);
      revealObserverRef.current.observe(el);
    }

    const sweep = () => {
      if (pendingRevealRef.current.size === 0) return;
      const limit = window.innerHeight + 140;
      const passed: HTMLElement[] = [];
      const visible: HTMLElement[] = [];
      for (const el of pendingRevealRef.current) {
        if (!el.isConnected) {
          pendingRevealRef.current.delete(el);
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (rect.top < limit) {
          pendingRevealRef.current.delete(el);
          revealObserverRef.current?.unobserve(el);
          if (rect.bottom <= 0) passed.push(el);
          else visible.push(el);
        }
      }
      if (passed.length > 0) {
        passed.forEach((el) => el.setAttribute("data-revealed", "true"));
        gsap.set(passed, { clearProps: "transform,opacity,visibility" });
      }
      revealElements(visible);
    };

    window.addEventListener("scroll", sweep, { passive: true });
    return () => {
      window.removeEventListener("scroll", sweep);
    };
  }, [loading, visibleIcons, gridRef]);

  // Page-load GSAP choreography, hero cursor tilt, and scroll parallax
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          reduceMotion: "(prefers-reduced-motion: reduce)",
          canHover: "(hover: hover) and (pointer: fine)",
        },
        (context) => {
          const reduceMotion = Boolean(context.conditions?.reduceMotion);
          const canHover = Boolean(context.conditions?.canHover);

          if (!reduceMotion) {
            const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
            tl.from(".hero-line", {
              yPercent: 105,
              duration: 0.78,
              stagger: 0.08,
            })
              .from(
                ".hero-fade",
                {
                  autoAlpha: 0,
                  y: 16,
                  duration: 0.6,
                  stagger: 0.06,
                  clearProps: "transform",
                },
                "-=0.45"
              )
              .from(
                ".specimen-stage",
                {
                  autoAlpha: 0,
                  scale: 0.94,
                  y: 20,
                  duration: 0.75,
                  clearProps: "transform",
                },
                "-=0.55"
              )
              .from(
                ".category-pill",
                {
                  autoAlpha: 0,
                  y: 10,
                  duration: 0.45,
                  stagger: { amount: 0.25, from: "start" },
                  ease: "power3.out",
                  clearProps: "transform,opacity,visibility",
                },
                "-=0.45"
              )
              .from(
                ".workbench-toolbar",
                {
                  autoAlpha: 0,
                  y: 8,
                  duration: 0.45,
                  ease: "power3.out",
                  clearProps: "transform,opacity,visibility",
                },
                "-=0.35"
              );
          }

          const card = specimenCardRef.current;
          if (card && canHover && !reduceMotion) {
            const rotX = gsap.quickTo(card, "rotationX", {
              duration: 0.45,
              ease: "power3.out",
            });
            const rotY = gsap.quickTo(card, "rotationY", {
              duration: 0.45,
              ease: "power3.out",
            });
            const glyphEl = specimenGlyphRef.current;
            const gX = glyphEl
              ? gsap.quickTo(glyphEl, "x", { duration: 0.45, ease: "power3.out" })
              : null;
            const gY = glyphEl
              ? gsap.quickTo(glyphEl, "y", { duration: 0.45, ease: "power3.out" })
              : null;

            const onMove = (e: PointerEvent) => {
              const rect = card.getBoundingClientRect();
              const nx = (e.clientX - rect.left) / rect.width - 0.5;
              const ny = (e.clientY - rect.top) / rect.height - 0.5;
              rotY(nx * 14);
              rotX(-ny * 12);
              gX?.(nx * 14);
              gY?.(ny * 10);
            };
            const onLeave = () => {
              rotX(0);
              rotY(0);
              gX?.(0);
              gY?.(0);
            };

            card.addEventListener("pointermove", onMove);
            card.addEventListener("pointerleave", onLeave);
            return () => {
              card.removeEventListener("pointermove", onMove);
              card.removeEventListener("pointerleave", onLeave);
            };
          }
        }
      );

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (specimenCardRef.current) {
          gsap.to(".specimen-parallax", {
            y: -34,
            ease: "none",
            scrollTrigger: {
              trigger: ".hero-section",
              start: "top top",
              end: "bottom top",
              scrub: 0.5,
            },
          });
        }
      });

      return () => mm.revert();
    },
    { scope: rootRef }
  );
}
