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
