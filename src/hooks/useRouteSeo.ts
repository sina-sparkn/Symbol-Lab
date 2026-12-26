import { useEffect } from "react";
import { slugifyCategory } from "@/constants/symbols";
import type { LibraryView } from "@/types/symbol";

export const SITE_URL = "https://sf-symbols.vercel.app";

const DEFAULT_TITLE = "Symbol Lab — 7,500+ Vector Icons & React SVG Components";
const DEFAULT_DESCRIPTION =
  "Browse, search, and inspect 7,500+ vector icons across 28 categories. Copy reusable React JSX components, clean SVG markup, or export PNGs. Independent web tool by Sina Zare, not affiliated with Apple Inc.";

function toTitleCase(label: string): string {
  return label
    .split(" ")
    .map((word) =>
      word === "&" ? "&" : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
}

function setMeta(selector: string, attr: "name" | "property", key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(url: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", url);
}

type RouteSeoParams =
  | { kind: "not-found"; pathname: string; enabled?: boolean }
  | {
      kind: "home";
      view: LibraryView;
      category: string;
      symbolSourceName?: string | null;
      enabled?: boolean;
    };

export function useRouteSeo(params: RouteSeoParams) {
  const enabled = params.enabled ?? true;
  const kind = params.kind;
  const pathname = params.kind === "not-found" ? params.pathname : "";
  const view = params.kind === "home" ? params.view : "category";
  const category = params.kind === "home" ? params.category : "";
  const symbolSourceName =
    params.kind === "home" ? params.symbolSourceName ?? "" : "";

  useEffect(() => {
    if (!enabled) return;
    let title = DEFAULT_TITLE;
    let description = DEFAULT_DESCRIPTION;
    let canonical = `${SITE_URL}/`;
    let robots = "index,follow";

    if (kind === "not-found") {
      title = "Page Not Found — Symbol Lab";
      description = "The requested page could not be found on Symbol Lab.";
      canonical = `${SITE_URL}${pathname}`;
      robots = "noindex,nofollow";
    } else if (symbolSourceName) {
      title = `${symbolSourceName} Icon (React JSX & SVG) — Symbol Lab`;
      description = `Inspect and copy the ${symbolSourceName} vector icon as a reusable React JSX component or clean SVG markup. Independent tool, not affiliated with Apple Inc.`;
      canonical = `${SITE_URL}/symbol/${encodeURIComponent(symbolSourceName)}`;
    } else if (view !== "category") {
      title = "My Library — Symbol Lab";
      description =
        "Manage your saved favorite symbols, recent history, and custom icon collections in Symbol Lab.";
      canonical = `${SITE_URL}/library`;
      robots = "noindex,follow";
    } else if (category) {
      const label = toTitleCase(category);
      const slug = slugifyCategory(category);
      title = `${label} Icons & Symbols (React JSX & SVG) — Symbol Lab`;
      description = `Browse, search, and copy ${label} vector icons as reusable React JSX components or clean SVG markup. Independent tool, not affiliated with Apple Inc.`;
      canonical = `${SITE_URL}/category/${slug}`;
    }

    document.title = title;
    setCanonical(canonical);
    setMeta('meta[name="description"]', "name", "description", description);
    setMeta('meta[name="robots"]', "name", "robots", robots);
    setMeta('meta[property="og:title"]', "property", "og:title", title);
    setMeta('meta[property="og:description"]', "property", "og:description", description);
    setMeta('meta[property="og:url"]', "property", "og:url", canonical);
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", title);
    setMeta('meta[name="twitter:description"]', "name", "twitter:description", description);
  }, [enabled, kind, pathname, view, category, symbolSourceName]);
}
