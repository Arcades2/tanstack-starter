import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { Link, Navigate, useRouter } from "@tanstack/react-router";
import { AppError, errorCode, errorMessage } from "@/lib/app-error";
import { m } from "@/paraglide/messages";
import { Button, buttonVariants } from "@/ui/button";

export type ErrorViewProps = { error: unknown };

// The one page shown when a page cannot render: the router's
// defaultErrorComponent and defaultNotFoundComponent, in the current layout.
// UNAUTHENTICATED sends the user to sign in; NOT_FOUND and FORBIDDEN send
// them home; anything else offers a retry and the request id to quote.
export function ErrorView({ error }: ErrorViewProps) {
  const router = useRouter();
  const code = errorCode(error);
  // The session ended: sign in, then come back to this page.
  if (code === "UNAUTHENTICATED") {
    return (
      <Navigate
        replace
        search={{ redirect: router.state.location.href }}
        to="/sign-in"
      />
    );
  }
  if (code === "NOT_FOUND" || code === "FORBIDDEN") {
    return (
      <ErrorLayout
        title={
          code === "NOT_FOUND"
            ? m.ui_error_not_found_title()
            : m.ui_error_forbidden_title()
        }
      >
        <p className="text-muted-foreground">{errorMessage(error)}</p>
        <Link className={buttonVariants()} to="/">
          {m.ui_error_back_home()}
        </Link>
      </ErrorLayout>
    );
  }
  return (
    <ErrorLayout title={m.ui_error_title()}>
      <p className="text-muted-foreground">
        {code === "INTERNAL" ? m.ui_error_retry_hint() : errorMessage(error)}
      </p>
      <RetryButton />
      {error instanceof AppError && error.requestId !== undefined ? (
        <p className="text-muted-foreground text-xs">
          {m.ui_error_reference({ requestId: error.requestId })}
        </p>
      ) : null}
    </ErrorLayout>
  );
}

export function NotFoundView() {
  return <ErrorView error={new AppError("NOT_FOUND")} />;
}
type ErrorLayoutProps = {
  title: string;
  children: React.ReactNode;
};

function ErrorLayout({ title, children }: ErrorLayoutProps) {
  return (
    <main className="mx-auto flex max-w-md flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {children}
    </main>
  );
}

// Clears the failed queries, then reloads the page's data.
function RetryButton() {
  const router = useRouter();
  const queryErrorResetBoundary = useQueryErrorResetBoundary();
  return (
    <Button
      onClick={() => {
        queryErrorResetBoundary.reset();
        void router.invalidate();
      }}
    >
      {m.ui_error_retry()}
    </Button>
  );
}
