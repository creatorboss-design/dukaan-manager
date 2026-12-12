export const routeImporters = {
  "/dashboard": () => import("../pages/Dashboard"),
  "/repairs": () => import("../pages/Repairs"),
  "/inventory": () => import("../pages/Inventory"),
  "/phones": () => import("../pages/Phones"),
  "/cashbook": () => import("../pages/CashBook"),
  "/customers": () => import("../pages/Customers"),
  "/analytics": () => import("../pages/Analytics"),
  "/sales": () => import("../pages/Sales"),
  "/settings": () => import("../pages/Settings"),
  "/team": () => import("../pages/Team"),
  "/download": () => import("../pages/Download"),
};

const prefetched = new Set();

export function prefetchRoute(path) {
  const importer = routeImporters[path];
  if (!importer || prefetched.has(path)) return;
  prefetched.add(path);
  importer().catch(() => {
    prefetched.delete(path);
  });
}

export function prefetchCoreRoutes() {
  const corePaths = [
    "/dashboard",
    "/repairs",
    "/inventory",
    "/cashbook",
    "/phones",
    "/customers",
    "/analytics",
    "/sales",
    "/settings",
    "/team",
  ];
  const run = () => {
    corePaths.forEach((p) => prefetchRoute(p));
  };
  if (typeof window !== "undefined" && "requestIdleCallback" in window) {
    window.requestIdleCallback(run, { timeout: 1500 });
  } else {
    setTimeout(run, 600);
  }
}
