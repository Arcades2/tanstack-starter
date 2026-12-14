// What a Derived app renames first: its name, shown in the header, the footer
// and the page title. Not translated.
export const siteConfig = {
  name: "tanstack-starter",
};

// The <title> of a page: "<page> · <site name>".
export function pageTitle(page: string): string {
  return `${page} · ${siteConfig.name}`;
}
