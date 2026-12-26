import { useCallback, useEffect, useState } from "react";
import { buildRouteUrl, parseRoute, type AppRoute } from "@/lib/router/routes";

export function useAppRoute() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== "undefined"
      ? parseRoute(window.location.pathname, window.location.search)
      : { kind: "home", query: "", filter: "All", scope: "all", view: "category" }
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname, window.location.search));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const pushRoute = useCallback(
    (
      target: Parameters<typeof buildRouteUrl>[0],
      state: Record<string, unknown> = {}
    ) => {
      const url = buildRouteUrl(target);
      const current = `${window.location.pathname}${window.location.search}`;
      if (url !== current) {
        window.history.pushState(state, "", url);
      }
    },
    []
  );

  const replaceRoute = useCallback(
    (
      target: Parameters<typeof buildRouteUrl>[0],
      state?: Record<string, unknown>
    ) => {
      const url = buildRouteUrl(target);
      const current = `${window.location.pathname}${window.location.search}`;
      const nextState = state ?? window.history.state ?? {};
      if (url !== current || state !== undefined) {
        window.history.replaceState(nextState, "", url);
      }
    },
    []
  );

  const navigateTo = useCallback((url: string) => {
    const current = `${window.location.pathname}${window.location.search}`;
    if (url !== current) {
      window.history.pushState({}, "", url);
    }
    const [pathname, qs = ""] = url.split("?");
    setRoute(parseRoute(pathname || "/", qs ? `?${qs}` : ""));
  }, []);

  return { route, pushRoute, replaceRoute, navigateTo };
}
