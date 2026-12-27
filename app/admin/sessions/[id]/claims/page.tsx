import Link from "next/link";
import { notFound } from "next/navigation";
import { AppError } from "@/lib/errors/app-error";
import { requireMember } from "@/server/auth/session";
import { getSessionClaimsPage } from "@/server/services/admin-claims-service";
import { ClaimsTable } from "@/features/admin/ClaimsTable";

export const instant = false;

export default async function AdminSessionClaimsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const member = await requireMember();
  const { id } = await params;
  const queryParams = await searchParams;
  const q = queryParams.q ?? "";
  const rawPage = Number(queryParams.page ?? "1");
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  let data;
  try {
    data = await getSessionClaimsPage({
      orgId: member.orgId,
      sessionId: id,
      query: q,
      page,
    });
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/admin/sessions/${id}`}
          className="text-sm font-medium text-primary underline"
        >
          ← Back to {data.session.title}
        </Link>
        <h1 className="mt-2 text-[31px] font-semibold leading-tight text-ink">
          Claims
        </h1>
        <p className="mt-1 text-sm text-muted">
          Search attendees, export CSV, or revoke and restore issued cards.
        </p>
      </div>

      <ClaimsTable
        sessionId={id}
        initialClaims={data.claims}
        total={data.total}
        page={data.page}
        totalPages={data.totalPages}
        initialQuery={q}
      />
    </div>
  );
}
