import { revalidateLogic, useStore } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import * as v from "valibot";
import { useAppForm } from "@/components/app-form";
import { commentMutations } from "@/domain/comments/mutations";
import { commentBodyMaxLength } from "@/domain/comments/schemas";
import { m } from "@/paraglide/messages";
import { FieldGroup } from "@/ui/field";

export type CommentFormProps = { postId: string; closed: boolean };

export function CommentForm({ postId, closed }: CommentFormProps) {
  const add = useMutation(commentMutations.add());
  const form = useAppForm({
    defaultValues: emptyComment,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: commentFormSchema },
    onSubmit: async ({ value, formApi }) => {
      await add.mutateAsync({ ...v.parse(commentFormSchema, value), postId });
      if (formApi.state.values.body === value.body) {
        formApi.reset(emptyComment);
      }
      toast.success(m.comments_added());
    },
  });
  const body = useStore(form.store, (state) => state.values.body);
  if (closed && body === "") {
    return null;
  }
  return (
    <form.AppForm>
      <form.Form>
        <FieldGroup>
          <form.AppField name="body">
            {(field) => <field.TextareaField label={m.comments_body_label()} />}
          </form.AppField>
          {closed ? null : (
            <form.SubmitButton className="self-start">
              {m.comments_add_submit()}
            </form.SubmitButton>
          )}
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  );
}

const commentFormSchema = v.object({
  body: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(() => m.comments_body_required()),
    v.maxLength(commentBodyMaxLength, () =>
      m.comments_body_too_long({ max: commentBodyMaxLength }),
    ),
  ),
});

const emptyComment = { body: "" };
