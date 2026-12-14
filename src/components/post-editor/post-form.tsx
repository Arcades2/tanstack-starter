import { revalidateLogic, useForm } from "@tanstack/react-form";
import * as v from "valibot";
import { FormTextField } from "@/components/form-text-field";
import {
  type PostContentInput,
  postTitleMaxLength,
} from "@/domain/posts/schemas";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import { FieldGroup } from "@/ui/field";
import { PostBodyField } from "./post-body-field";

const postFormSchema = v.object({
  title: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(() => m.posts_title_required()),
    v.maxLength(postTitleMaxLength, () =>
      m.posts_title_too_long({ max: postTitleMaxLength }),
    ),
  ),
  body: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(() => m.posts_body_required()),
  ),
});

// The title and the text of a post, validated, handed to `onSubmit`.
export function PostForm({
  initial,
  submitLabel,
  pending,
  onSubmit,
}: {
  initial: PostContentInput;
  submitLabel: string;
  pending: boolean;
  onSubmit: (content: PostContentInput) => void;
}) {
  const form = useForm({
    defaultValues: initial,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: postFormSchema },
    onSubmit: ({ value }) => onSubmit(v.parse(postFormSchema, value)),
  });
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <form.Field name="title">
          {(field) => (
            <FormTextField field={field} label={m.posts_title_label()} />
          )}
        </form.Field>
        <form.Field name="body">
          {(field) => <PostBodyField field={field} />}
        </form.Field>
        <Button className="self-start" disabled={pending} type="submit">
          {submitLabel}
        </Button>
      </FieldGroup>
    </form>
  );
}
