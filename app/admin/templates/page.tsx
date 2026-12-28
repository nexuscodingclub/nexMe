import { requireMember } from "@/server/auth/session";
import { listTemplates } from "@/server/services/template-service";
import { TemplateList } from "@/features/admin/TemplateList";

export const instant = false;

export default async function AdminTemplatesPage() {
  const member = await requireMember();
  const templates = await listTemplates(member.orgId);

  const items = templates
    .filter((tpl) => tpl.versions.length > 0)
    .map((tpl) => {
      const latest = tpl.versions[0]!;
      return {
        id: tpl.id,
        name: tpl.name,
        type: tpl.type,
        isBuiltIn: tpl.orgId === null,
        archived: tpl.archivedAt !== null,
        latestVersion: latest.version,
        width: latest.width,
        height: latest.height,
      };
    });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[31px] font-semibold leading-tight text-ink">
          Templates
        </h1>
        <p className="mt-2 text-base text-muted">
          Upload custom backgrounds and position fields. Built-in templates can
          be duplicated to customise.
        </p>
      </div>

      <TemplateList initialTemplates={items} />
    </div>
  );
}
