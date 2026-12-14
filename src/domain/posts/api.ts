import {
  type MutationFunctionContext,
  mutationOptions,
  queryOptions,
} from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import * as v from "valibot";
import { validate } from "@/lib/validate";
import {
  authMiddleware,
  optionalAuthMiddleware,
  requirePermission,
} from "@/middleware/auth";
import { transactionMiddleware } from "@/middleware/transaction";
import { db } from "@/platform/db/client.server";
import {
  getAuthoredPost,
  getReadablePost,
  listAuthoredPosts,
  listPublishedPosts,
} from "./reader.server";
import { deletePost, draftPost, editPost, publishPost } from "./service.server";

// trop de mélange ici

// A rule the post editor's schema and the server functions' share.
// Ceci devrait $etre dans un fichier consts spécifique à post. Cette constante devrait être aussi utilisée dans la définition du schema db pour la taille max de la colonne en db
export const postTitleMaxLength = 120;

// Ce fichier doit export postQueries et être renommé queries. Les mutations sous le même format dans un fichier mutations.
// Les server fonctions dans un fichier rpc ?
export const postQueries = {
  all: () => ["posts"] as const,
  listPublished: () =>
    queryOptions({
      queryKey: [...postQueries.all(), "published"],
      queryFn: () => listPublishedPostsFn(),
    }),
};

// Every query of the feature starts with it: a mutation refreshes them all.
export const postsQueryKey = ["posts"] as const;

// Public: anyone reads the published posts.
export const listPublishedPostsFn = createServerFn().handler(() =>
  listPublishedPosts(db),
);

export const publishedPostsQueryOptions = queryOptions({
  queryKey: [...postsQueryKey, "published"],
  queryFn: () => listPublishedPostsFn(),
});

// The reader may be a visitor; an author also reads their own drafts. A
// post they may not read is missing: the 404.
const readPostSchema = v.object({ postId: v.string() });

export const getPostFn = createServerFn()
  .middleware([optionalAuthMiddleware])
  .validator(validate(readPostSchema))
  .handler(async ({ context: { session }, data: { postId } }) => {
    const post = await getReadablePost(db, postId, session?.user.id ?? null);
    if (post === null) {
      throw notFound();
    }
    return post;
  });

export type ReadablePost = Awaited<ReturnType<typeof getPostFn>>;

export const postQueryOptions = (postId: string) =>
  queryOptions({
    queryKey: [...postsQueryKey, "post", postId],
    queryFn: () => getPostFn({ data: { postId } }),
  });

// The signed-in author's own posts, drafts included.
export const listMyPostsFn = createServerFn()
  .middleware([authMiddleware, requirePermission({ post: ["create"] })])
  .handler(({ context: { session } }) =>
    listAuthoredPosts(db, session.user.id),
  );

export const myPostsQueryOptions = queryOptions({
  queryKey: [...postsQueryKey, "mine"],
  queryFn: () => listMyPostsFn(),
});

export type AuthoredPost = Awaited<ReturnType<typeof listMyPostsFn>>[number];

export const getMyPostFn = createServerFn()
  .middleware([authMiddleware, requirePermission({ post: ["create"] })])
  .validator(validate(readPostSchema))
  .handler(async ({ context: { session }, data: { postId } }) => {
    const post = await getAuthoredPost(db, postId, session.user.id);
    if (post === null) {
      throw notFound();
    }
    return post;
  });

export const myPostQueryOptions = (postId: string) =>
  queryOptions({
    queryKey: [...postsQueryKey, "mine", postId],
    queryFn: () => getMyPostFn({ data: { postId } }),
  });

const postIdSchema = v.pipe(v.string(), v.uuid());

const postContentSchema = v.object({
  title: v.pipe(v.string(), v.nonEmpty(), v.maxLength(postTitleMaxLength)),
  body: v.pipe(v.string(), v.nonEmpty()),
});

const postTargetSchema = v.object({ postId: postIdSchema });

const editPostSchema = v.object({
  ...postContentSchema.entries,
  ...postTargetSchema.entries,
});

export type PostContentInput = v.InferOutput<typeof postContentSchema>;
type PostTargetInput = v.InferOutput<typeof postTargetSchema>;
type EditPostInput = v.InferOutput<typeof editPostSchema>;

export const draftPostFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ post: ["create"] }),
    transactionMiddleware,
  ])
  .validator(validate(postContentSchema))
  .handler(({ context: { tx, session }, data }) =>
    draftPost(tx, session.user.id, data),
  );

export const editPostFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ post: ["update"] }),
    transactionMiddleware,
  ])
  .validator(validate(editPostSchema))
  .handler(({ context: { tx, session }, data }) =>
    editPost(tx, session.user.id, data),
  );

export const publishPostFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ post: ["publish"] }),
    transactionMiddleware,
  ])
  .validator(validate(postTargetSchema))
  .handler(({ context: { tx, session }, data }) =>
    publishPost(tx, session.user.id, data),
  );

export const deletePostFn = createServerFn({ method: "POST" })
  .middleware([
    authMiddleware,
    requirePermission({ post: ["delete"] }),
    transactionMiddleware,
  ])
  .validator(validate(postTargetSchema))
  .handler(({ context: { tx, session }, data }) =>
    deletePost(tx, session.user.id, data),
  );

export const draftPostMutationOptions = mutationOptions({
  mutationKey: [...postsQueryKey, "draft"],
  onSettled: refreshPosts,
  mutationFn: (input: PostContentInput) => draftPostFn({ data: input }),
});

export const editPostMutationOptions = mutationOptions({
  mutationKey: [...postsQueryKey, "edit"],
  onSettled: refreshPosts,
  mutationFn: (input: EditPostInput) => editPostFn({ data: input }),
});

export const publishPostMutationOptions = mutationOptions({
  mutationKey: [...postsQueryKey, "publish"],
  onSettled: refreshPosts,
  mutationFn: (input: PostTargetInput) => publishPostFn({ data: input }),
});

export const deletePostMutationOptions = mutationOptions({
  mutationKey: [...postsQueryKey, "delete"],
  onSettled: refreshPosts,
  mutationFn: (input: PostTargetInput) => deletePostFn({ data: input }),
});

// Every page that shows posts reads them again.
function refreshPosts(
  _data: unknown,
  _error: unknown,
  _variables: unknown,
  _onMutateResult: unknown,
  { client }: MutationFunctionContext,
) {
  return client.invalidateQueries({ queryKey: postsQueryKey });
}
