import { createFileRoute, redirect } from "@tanstack/react-router";

/** The old Archive address: the category page (/portraits …) now shows every shoot. */
export const Route = createFileRoute("/gallery/$category")({
  beforeLoad: ({ params }) => { throw redirect({ to: "/$category", params: { category: params.category }, statusCode: 301 }); },
});
