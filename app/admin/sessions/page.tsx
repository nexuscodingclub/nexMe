import { formatInTimezone } from "@/lib/time/timezone";
import { requireMember } from "@/server/auth/session";
import { listSessions } from "@/server/services/session-service";
import { SessionList } from "@/features/admin/SessionList";

export const instant = false;

export default async function AdminSessionsPage() {
  const member = await requireMember();
  const { sessions, timezone } = await listSessions(member.orgId);

  const items = sessions.map((session) => {
    const allCodes = session.cards.flatMap((card) => card.accessCodes);
    return {
      id: session.id,
      title: session.title,
      speaker: session.speaker,
      venue: session.venue,
      startsAtLabel: formatInTimezone(session.startsAt, timezone),
      endsAtLabel: formatInTimezone(session.endsAt, timezone),
      status: session.status,
      codeCount: allCodes.length,
      totalClaims: allCodes.reduce((sum, code) => sum + code.claimCount, 0),
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[31px] font-semibold leading-tight text-ink">
          Sessions
        </h1>
        <p className="mt-2 text-base text-muted">
          Create sessions, assign card templates, and generate unlock codes.
        </p>
      </div>

      <SessionList initialSessions={items} timezone={timezone} />
    </div>
  );
}
