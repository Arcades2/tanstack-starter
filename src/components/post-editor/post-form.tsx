import { revalidateLogic } from "@tanstack/react-form";
import * as v from "valibot";
import { useAppForm } from "@/components/app-form";
import {
  type PostContentInput,
  postTitleMaxLength,
} from "@/domain/posts/schemas";
import { m } from "@/paraglide/messages";
import { FieldGroup } from "@/ui/field";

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

export type PostFormProps = {
  initial: PostContentInput;
  submitLabel: string;
  onSubmit: (content: PostContentInput) => Promise<unknown>;
};

// The title and the text of a post, validated, handed to `onSubmit`, which
// keeps the submit button disabled until it settles.
export function PostForm({ initial, submitLabel, onSubmit }: PostFormProps) {
  const form = useAppForm({
    defaultValues: initial,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: postFormSchema },
    onSubmit: ({ value }) => onSubmit(v.parse(postFormSchema, value)),
  });
  return (
    <form.AppForm>
      <form.Form>
        <FieldGroup>
          <form.AppField name="title">
            {(field) => <field.TextField label={m.posts_title_label()} />}
          </form.AppField>
          <form.AppField name="body">
            {(field) => (
              <field.TextareaField
                className="min-h-64"
                label={m.posts_body_label()}
              />
            )}
          </form.AppField>
          <form.SubmitButton className="self-start">
            {submitLabel}
          </form.SubmitButton>
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  );
}
