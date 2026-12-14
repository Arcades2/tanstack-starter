import { useMutation } from "@tanstack/react-query";
import { authMutations } from "@/domain/auth/mutations";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import { FieldSeparator } from "@/ui/field";

export type GoogleSignInProps = { callbackURL: string };

export function GoogleSignIn({ callbackURL }: GoogleSignInProps) {
  const signIn = useMutation(authMutations.signInWithGoogle());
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
