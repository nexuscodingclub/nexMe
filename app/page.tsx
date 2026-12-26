export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-full rounded-[var(--radius-panel)] border border-border bg-surface p-8">
        <p className="text-sm font-medium text-muted">Session Pass Studio</p>
        <h1 className="mt-2 text-[31px] font-semibold leading-tight text-ink">
          Shareable session cards and certificates
        </h1>
        <p className="mt-4 text-base text-muted">
          The foundation is ready. Code entry, sign-in, and card claiming arrive
          in upcoming phases.
        </p>
      </div>
    </main>
  );
}
