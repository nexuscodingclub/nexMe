import { notFound } from "next/navigation";
import { formatAccessCode } from "@/lib/codes/access-code";
import { AppError } from "@/lib/errors/app-error";
import {
  formatInTimezone,
  utcToZonedDateTimeLocal,
} from "@/lib/time/timezone";
import { requireMember } from "@/server/auth/session";
import { getSessionDetail } from "@/server/services/session-service";
import { SessionEditor } from "@/features/admin/SessionEditor";

export const instant = false;

export default async function AdminSessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const member = await requireMember();
  const { id } = await params;

  let detail;
  try {
    detail = await getSessionDetail(member.orgId, id);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  }

  const { session, templates, timezone } = detail;

  const initialSession = {
    id: session.id,
    title: session.title,
    speaker: session.speaker,
    venue: session.venue,
    startsAtLocal: utcToZonedDateTimeLocal(session.startsAt, timezone),
    endsAtLocal: utcToZonedDateTimeLocal(session.endsAt, timezone),
    status: session.status,
    cards: session.cards.map((card) => ({
      id: card.id,
      type: card.type,
      templateVersionId: card.templateVersionId,
      templateName: card.templateVersion.template.name,
      codes: card.accessCodes.map((code) => ({
        id: code.id,
        code: code.code,
        formattedCode: formatAccessCode(code.code),
        opensAtLocal: utcToZonedDateTimeLocal(code.opensAt, timezone),
        closesAtLocal: utcToZonedDateTimeLocal(code.closesAt, timezone),
        opensAtLabel: formatInTimezone(code.opensAt, timezone),
        closesAtLabel: formatInTimezone(code.closesAt, timezone),
        maxClaims: code.maxClaims,
        claimCount: code.claimCount,
        disabled: code.disabledAt !== null,
      })),
    })),
  };

  const templateOptions = templates
    .filter((tpl) => tpl.versions.length > 0)
    .map((tpl) => {
      const latest = tpl.versions[0]!;
      return {
        id: tpl.id,
        name: tpl.name,
        type: tpl.type,
        latestVersionId: latest.id,
        version: latest.version,
        width: latest.width,
        height: latest.height,
      };
    });

  return (
    <SessionEditor
      initialSession={initialSession}
      templates={templateOptions}
      timezone={timezone}
    />
  );
}
