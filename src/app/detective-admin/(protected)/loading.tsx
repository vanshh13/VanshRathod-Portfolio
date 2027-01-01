export default function AdminSectionLoading() {
  const bar = "animate-pulse bg-muted motion-reduce:animate-none";

  return (
    <section aria-busy="true" className="space-y-6">
      <p role="status" className="sr-only">
        Loading admin section
      </p>

      <div className="rounded-2xl border border-border/60 bg-card p-6">
        <div className={`${bar} h-9 w-56 rounded-lg`} />
        <div className={`${bar} mt-3 h-4 w-full max-w-md rounded-full`} />
      </div>

      <div className="space-y-3">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="flex items-center gap-4 rounded-xl border border-border/60 bg-card p-5"
          >
            <div className={`${bar} h-10 w-10 shrink-0 rounded-lg`} />
            <div className="flex-1 space-y-2">
              <div className={`${bar} h-4 w-1/3 rounded-full`} />
              <div className={`${bar} h-3 w-2/3 rounded-full`} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}