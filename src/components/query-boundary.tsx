import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { CatchBoundary } from "@tanstack/react-router";
import { type ReactNode, Suspense } from "react";
import { errorMessage } from "@/lib/app-error";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";

export type QueryBoundaryProps = {
  children: ReactNode;
  // What shows while the data loads; nothing by default.
  fallback?: ReactNode;
};

// Around a component whose read its route's loader does not await
// (docs/conventions/queries.md): it shows `fallback` while the data loads,
// and if the read fails, the error and a retry in its place, so the rest of
// the page stays.
export function QueryBoundary({
  children,
  fallback = null,
}: QueryBoundaryProps) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <CatchBoundary
          errorComponent={({ error, reset: retry }) => (
            <QueryError
              error={error}
              onRetry={() => {
                reset();
                retry();
              }}
            />
          )}
          getResetKey={() => 0}
        >
          <Suspense fallback={fallback}>{children}</Suspense>
        </CatchBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}

type QueryErrorProps = {
  error: unknown;
  onRetry: () => void;
};

function QueryError({ error, onRetry }: QueryErrorProps) {
  return (
    <div className="flex flex-col items-start gap-2" role="alert">
      <p className="text-muted-foreground text-sm">{errorMessage(error)}</p>
      <Button onClick={onRetry} size="sm" variant="outline">
        {m.ui_error_retry()}
      </Button>
    </div>
  );
}
