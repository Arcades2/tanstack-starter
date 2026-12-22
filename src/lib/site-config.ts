export const siteConfig = {
  name: "tanstack-starter",
  timeZone: "Europe/Paris",
};

export function pageTitle(page: string): string {
  return `${page} · ${siteConfig.name}`;
}
