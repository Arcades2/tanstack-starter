import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_public/")({
  component: Home,
});

function Home() {
  return (
    <main>
      <h1>tanstack-starter</h1>
    </main>
  );
}
