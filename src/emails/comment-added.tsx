import { Button, Text } from "react-email";
import { m } from "@/paraglide/messages";
import type { Locale } from "@/paraglide/runtime";
import { EmailLayout, emailButton } from "./email-layout";
import { renderEmail } from "./render-email";

export function renderCommentAdded({
  commenterName,
  postTitle,
  body,
  url,
  locale,
}: {
  commenterName: string;
  postTitle: string;
  body: string;
  url: string;
  locale: Locale;
}) {
  return renderEmail({
    template: "comment-added",
    subject: m.comments_email_subject({ postTitle }, { locale }),
    body: (
      <EmailLayout
        locale={locale}
        preview={m.comments_email_preview({ commenterName }, { locale })}
      >
        <Text>
          {m.comments_email_intro({ commenterName, postTitle }, { locale })}
        </Text>
        <Text style={quote}>{body}</Text>
        <Button href={url} style={emailButton}>
          {m.comments_email_button({}, { locale })}
        </Button>
      </EmailLayout>
    ),
  });
}

const quote = {
  borderLeft: "3px solid #e4e4e7",
  paddingLeft: "12px",
  whiteSpace: "pre-line",
} as const;
