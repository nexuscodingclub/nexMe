import { Suspense } from "react";
import Link from "next/link";
import { CodeEntryForm } from "@/features/claim/CodeEntryForm";

async function CodeEntryFromQuery({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const params = await searchParams;
  return <CodeEntryForm initialCode={params.code ?? ""} />;
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-12 text-center">
      <p className="text-sm font-medium text-muted">Session Pass Studio</p>
      <h1 className="mt-2 text-[31px] font-semibold leading-tight text-ink">
        Get your session card
      </h1>
      <p className="mt-2 text-base text-muted">
        Enter your code to unlock an attending card or completion certificate.
      </p>

      <div className="mt-8 w-full">
        <Suspense fallback={<CodeEntryForm />}>
          <CodeEntryFromQuery searchParams={searchParams} />
        </Suspense>
      </div>

      <p className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm text-muted">
        <Link href="/my-cards" className="font-medium text-primary underline">
          My cards
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/privacy" className="font-medium text-primary underline">
          Privacy
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/admin" className="font-medium text-primary underline">
          Organiser area
        </Link>
      </p>
    </main>
  );
}
