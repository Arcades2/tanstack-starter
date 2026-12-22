import { revalidateLogic, useStore } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import * as v from "valibot";
import { useAppForm } from "@/components/app-form";
import { postMutations } from "@/domain/posts/mutations";
import { closingCommentMaxLength } from "@/domain/posts/schemas";
import type { ReadablePost } from "@/domain/posts/server-fns";
import { m } from "@/paraglide/messages";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/ui/alert-dialog";
import { Button } from "@/ui/button";

export type PostCloseButtonProps = {
  post: Pick<ReadablePost, "id" | "title">;
  closed: boolean;
};

export function PostCloseButton({ post, closed }: PostCloseButtonProps) {
  const close = useMutation(postMutations.close());
  const form = useAppForm({
    defaultValues: { closingComment: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: postCloseFormSchema },
    onSubmit: async ({ value, formApi }) => {
      await close.mutateAsync({
        ...v.parse(postCloseFormSchema, value),
        postId: post.id,
      });
      formApi.reset();
      toast.success(m.posts_closed({ title: post.title }));
    },
  });
  const closingComment = useStore(
    form.store,
    (state) => state.values.closingComment,
  );
  if (closed && closingComment === "") {
    return null;
  }
  return (
    <AlertDialog
      onOpenChange={(open) => {
        if (closed && !open) {
          form.reset();
        }
      }}
    >
      <AlertDialogTrigger
        render={<Button className="self-start" variant="outline" />}
      >
        {m.posts_close_button()}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form.AppForm>
          <form.Form className="contents">
            <AlertDialogHeader>
              <AlertDialogTitle>{m.posts_close_title()}</AlertDialogTitle>
              <AlertDialogDescription>
                {m.posts_close_description({ title: post.title })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <form.AppField name="closingComment">
              {(field) => (
                <field.TextareaField label={m.posts_closing_comment_label()} />
              )}
            </form.AppField>
            <AlertDialogFooter>
              <AlertDialogCancel>{m.posts_close_cancel()}</AlertDialogCancel>
              {closed ? null : (
                <form.SubmitButton>{m.posts_close_submit()}</form.SubmitButton>
              )}
            </AlertDialogFooter>
          </form.Form>
        </form.AppForm>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const postCloseFormSchema = v.object({
  closingComment: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(() => m.posts_closing_comment_required()),
    v.maxLength(closingCommentMaxLength, () =>
      m.posts_closing_comment_too_long({ max: closingCommentMaxLength }),
    ),
  ),
});
