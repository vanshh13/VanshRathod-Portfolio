import Link from "next/link";

export default function ProjectNotFound() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-3xl flex-col items-start justify-center px-6 py-16 sm:px-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand">404</p>
      <h1 className="mt-2 font-heading text-3xl font-semibold">Project not found</h1>
      <p className="mt-3 text-muted-foreground">
        This project may be unpublished or the address may be incorrect.
      </p>
      <Link
        href="/#projects"
        className="mt-6 inline-flex min-h-10 items-center rounded-full bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground hover:bg-brand/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Back to all projects
      </Link>
    </main>
  );
}
