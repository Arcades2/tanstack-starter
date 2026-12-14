export const siteConfig = {
  name: "tanstack-starter",
};

export function pageTitle(page: string): string {
  return `${page} · ${siteConfig.name}`;
}
