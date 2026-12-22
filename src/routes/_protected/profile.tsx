import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { PasswordChangeForm } from "@/components/password-change-form";
import { ProfileNameForm } from "@/components/profile-name-form";
import { SignOutEverywhereButton } from "@/components/sign-out-everywhere-button";
import { authQueries } from "@/domain/auth/queries";
import { pageTitle } from "@/lib/site-config";
import { m } from "@/paraglide/messages";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/ui/card";

export const Route = createFileRoute("/_protected/profile")({
  head: () => ({ meta: [{ title: pageTitle(m.auth_profile_title()) }] }),
  component: Profile,
});

function Profile() {
  const { data: session } = useSuspenseQuery(authQueries.session());
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8">
      <h1 className="text-3xl font-semibold">{m.auth_profile_title()}</h1>
      <ProfileSection
        description={m.auth_profile_name_description()}
        title={m.auth_profile_name_title()}
      >
        <ProfileNameForm />
      </ProfileSection>
      {session?.session.impersonatedBy ? null : (
        <>
          <ProfileSection
            description={m.auth_password_change_description()}
            title={m.auth_password_change_title()}
          >
            <PasswordChangeForm />
          </ProfileSection>
          <ProfileSection
            description={m.auth_sessions_description()}
            title={m.auth_sessions_title()}
          >
            <SignOutEverywhereButton />
          </ProfileSection>
        </>
      )}
    </main>
  );
}

type ProfileSectionProps = {
  title: string;
  description: string;
  children: ReactNode;
};

function ProfileSection({ title, description, children }: ProfileSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
