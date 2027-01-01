export default function LoadingProjectPage() {
  return (
    <main
      aria-busy="true"
      className="mx-auto w-full max-w-6xl animate-pulse px-6 py-10 sm:px-10 sm:py-14 lg:px-16 motion-reduce:animate-none"
    >
      <div className="h-10 w-40 rounded-full bg-muted" />
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="space-y-5">
          <div className="h-6 w-40 rounded-full bg-muted" />
          <div className="h-16 max-w-xl rounded-2xl bg-muted" />
          <div className="h-20 max-w-lg rounded-2xl bg-muted" />
          <div className="h-12 w-48 rounded-full bg-muted" />
        </div>
        <div className="aspect-[16/11] rounded-3xl bg-muted" />
      </div>
      <div className="mt-16 h-48 rounded-2xl bg-muted" />
    </main>
  );
}
