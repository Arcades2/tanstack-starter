import { useMutation } from "@tanstack/react-query";
import { signInWithGoogleMutationOptions } from "@/domain/auth/api";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import { FieldSeparator } from "@/ui/field";

// "Continue with Google", above the email and password form. It signs in an
// account or creates one: Google lands back on `callbackURL`.
export function GoogleSignIn({ callbackURL }: { callbackURL: string }) {
  const signIn = useMutation(signInWithGoogleMutationOptions);
  return (
    <>
      <Button
        disabled={signIn.isPending}
        onClick={() => signIn.mutate({ callbackURL })}
        type="button"
        variant="outline"
      >
        {m.auth_google_button()}
      </Button>
      <FieldSeparator>{m.auth_or_separator()}</FieldSeparator>
    </>
  );
}
