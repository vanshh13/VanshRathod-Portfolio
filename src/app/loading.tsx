export default function Loading() {
  const bar = "block animate-pulse bg-muted motion-reduce:animate-none";

  return (
    <main
      aria-busy="true"
      className="mx-auto flex min-h-[70vh] max-w-6xl flex-col justify-center px-6 pt-24 sm:px-10 lg:px-16"
    >
      <div role="status">
        <span className="sr-only">Loading portfolio</span>
        <span className={`${bar} mb-6 h-4 w-40 rounded-full`} />
        <span className={`${bar} h-16 max-w-2xl rounded-2xl sm:h-24`} />
        <span className={`${bar} mt-6 h-5 max-w-xl rounded-full`} />
        <span className={`${bar} mt-3 h-5 max-w-lg rounded-full`} />
        <div className="mt-8 flex gap-3">
          <span className={`${bar} h-11 w-36 rounded-full`} />
          <span className={`${bar} h-11 w-28 rounded-full`} />
        </div>
      </div>
    </main>
  );
}