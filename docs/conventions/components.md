# Components

## A component folder is imported through its `index.ts`

`@/components/post-editor` is the folder's only entry; its other files are not
importable from outside. `index.ts` is the one barrel file allowed.

Why: the subcomponents make no sense without their parent, so the folder hides
them.

```ts
import { PostEditor } from "@/components/post-editor";
```

Check: `noRestrictedImports` (`@/components/*/*`) and `noBarrelFile`, off only
for `src/components/*/index.ts`, in `biome.jsonc`.

## A component's props are a named `<Component>Props` type

A component takes its props through a type named after it, declared right
above it, and exported with it. A component of no
props takes none. A component its file keeps to itself keeps its type to
itself too.

Why: a page or a test that wraps the component names its props without
`ComponentProps<typeof …>`, and the signature stays one line.

```tsx
export type UserRoleSelectProps = {
  user: AdminUser;
  disabled: boolean;
};

export function UserRoleSelect({ user, disabled }: UserRoleSelectProps) {
```

Check: `tooling/biome/props-type.grit`, on `src/components/`, `src/routes/`
and the entry points.

## shadcn components go to `src/ui/` through the CLI

Add a primitive with the shadcn CLI, then format it. `components.json` puts it
in `src/ui/`, on Base UI (`base-nova`). Add only what a screen uses.

Why: the file stays as upstream writes it, so a later `add --overwrite` shows
a readable diff. The strict Biome rules that upstream code breaks are turned
off for `src/ui/**` in `biome.jsonc` instead of patched in the files.

One exception: `src/ui/sonner.tsx` reads the theme from `@/lib/theme`, not
from `next-themes`. After `add --overwrite sonner`, put that import back and
remove `next-themes`.

```sh
make shell
pnpm dlx shadcn@<version> add dialog
exit
make format
```

Upstream text stays English in `src/ui/`: give a translated `aria-label` where
the component takes one (`<SidebarTrigger aria-label={m.ui_sidebar_toggle()} />`).
The screen-reader titles of the mobile sidebar and the sheet's "Close" stay
English until a screen needs them translated.

A hook the CLI adds goes to `src/lib/` (the `hooks` alias): `use-mobile.ts`
is upstream code too, kept as written.

## Colors change through the CSS variables only

A Derived app restyles the app by editing the variables of `:root` and `.dark`
in `src/styles.css`, never the classes of `src/ui/`. Two copies of
`--background` live outside the CSS and change with it: the `theme-color`
meta of `src/routes/__root.tsx`, and `public/favicon.svg`.

Why: the components keep reading the same tokens (`bg-primary`,
`text-muted-foreground`), so a re-added component takes the new colors.

```css
:root {
  --primary: oklch(0.55 0.2 260);
}
```

## Classes merge with `cn` from the `cn` package

Import `cn` from `cn`, as the shadcn components do. There is no
`@/lib/utils` or `@/lib/cn`: a file that only re-exports would be a barrel.
`components.json` still names `@/lib/cn` because the CLI requires a `utils`
alias; if an added file imports from it, change the import to `cn`.

Why: one import for the code we write and the code shadcn writes.

```ts
import { cn } from "cn";
```

Class order is not checked: Biome's `useTailwindSortedClasses` does not know
the colors of `@theme` and moves them to the front, so it is off.

## The theme comes from `@/lib/theme`

Read it with `useTheme()` and change it with `setTheme()`. Never read
`localStorage` or add `next-themes`.

Why: the inline script that sets the theme before the first paint and the hook
share one storage key and one parser.

```tsx
const theme = useTheme();
setTheme("dark");
```

## A link that looks like a button is a `Link`

Navigation is a `Link` styled with `buttonVariants` from `@/ui/button`; a
`Button` is for an action on the page.

Why: a `Button` rendering a `Link` keeps the role `button`, so a screen
reader announces an action where the browser opens a page, and
`getByRole("link")` does not find it.

```tsx
<Link
  className={buttonVariants({ size: "sm", variant: "ghost" })}
  to="/my-posts/new"
>
  {m.posts_new_link()}
</Link>;
```

## Decisions held by the code

What the code does that its names cannot say, by file.

- `src/components/post-article.tsx`: a post's paragraphs are the blocks of
  its text separated by a blank line.
- `src/lib/sidebar-cookie.ts`: the server renders the sidebar as the user
  left it, so it does not flash open then collapse; it is open until the
  user collapses it once. The cookie is the one `src/ui/sidebar.tsx` writes,
  named as upstream's `SIDEBAR_COOKIE_NAME`.
- `src/lib/theme.ts`: `parseTheme`, `resolveTheme`, `applyTheme` and
  `applyStoredTheme` also run in the inline script of `<head>`, serialized
  with `toString()`: they reference nothing outside themselves, and are
  passed as arguments, so minified names still match. The script runs before
  the first paint, so the page never flashes the wrong theme, and changes
  `<html>`'s class and style before hydration (`suppressHydrationWarning` in
  `__root.tsx`).
- The theme store keeps one set of browser listeners for every subscriber,
  added with the first and removed with the last: another tab changes the
  theme (`storage`), or the OS switches while on system (`media`).
  `matchMedia` returns a new list on each call, so the store keeps the one it
  listens to. The server cannot read `localStorage`: it renders `system`, and
  the client re-renders with the stored theme after hydration.
