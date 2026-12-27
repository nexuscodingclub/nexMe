import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { formatAccessCode } from "@/lib/codes/access-code";
import { getServerEnv } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { requireMember } from "@/server/auth/session";
import { getCodeForScreen } from "@/server/services/code-service";

export const instant = false;

export default async function CodeScreenPage({
  params,
}: {
  params: Promise<{ id: string; codeId: string }>;
}) {
  const member = await requireMember();
  const { id, codeId } = await params;

  let record;
  try {
    record = await getCodeForScreen(member.orgId, codeId);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  }

  if (record.sessionCard.session.id !== id) {
    notFound();
  }

  const formattedCode = formatAccessCode(record.code);
  const appUrl = getServerEnv().APP_URL.replace(/\/+$/, "");
  const entryUrl = `${appUrl}/?code=${encodeURIComponent(formattedCode)}`;
  const qrDataUrl = await QRCode.toDataURL(entryUrl, {
    width: 360,
    margin: 2,
    color: {
      dark: "#161a2b",
      light: "#ffffff",
    },
  });

  const isCompletion = record.sessionCard.type === "COMPLETION";

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/admin/sessions/${id}`}
          className="text-sm font-medium text-primary underline"
        >
          ← Back to session
        </Link>
      </div>

      <section className="flex flex-col items-center rounded-[var(--radius-panel)] border border-border bg-surface p-8 text-center">
        <span className="inline-block rounded-[var(--radius-control)] bg-highlight px-3 py-1 text-sm font-semibold text-[#161a2b]">
          {isCompletion ? "Completion certificate" : "Attending card"}
        </span>

        <h1 className="mt-4 text-[31px] font-semibold leading-tight text-ink">
          {record.sessionCard.session.title}
        </h1>
        <p className="mt-1 text-base text-muted">
          Scan the QR code or enter the code below at {appUrl}
        </p>

        <div className="mt-8 rounded-[var(--radius-panel)] border-2 border-dashed border-highlight bg-bg px-8 py-6">
          <p className="font-mono text-4xl font-bold tracking-wider text-ink sm:text-5xl">
            {formattedCode}
          </p>
        </div>

        {/* Data URL generated server-side with qrcode; no external network image needed. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={qrDataUrl}
          alt={`QR code opening ${entryUrl}`}
          width={280}
          height={280}
          className="mt-8 rounded-[var(--radius-panel)] border border-border bg-white p-2"
        />

        <p className="mt-4 break-all text-xs text-muted">{entryUrl}</p>
      </section>
    </div>
  );
}
