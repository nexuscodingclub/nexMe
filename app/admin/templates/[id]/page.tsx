import { notFound } from "next/navigation";
import { AppError } from "@/lib/errors/app-error";
import type { TemplateLayout } from "@/lib/validation/template-layout";
import { requireMember } from "@/server/auth/session";
import { getTemplateDetail } from "@/server/services/template-service";
import { TemplateEditor } from "@/features/admin/TemplateEditor";

export const instant = false;

export default async function AdminTemplateEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const member = await requireMember();
  const { id } = await params;

  let tpl;
  try {
    tpl = await getTemplateDetail(member.orgId, id);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  }

  if (tpl.orgId !== member.orgId || tpl.versions.length === 0) {
    notFound();
  }

  const latest = tpl.versions[0]!;

  return (
    <TemplateEditor
      templateId={tpl.id}
      templateName={tpl.name}
      templateType={tpl.type}
      currentVersion={latest.version}
      initialLayout={latest.layout as TemplateLayout}
    />
  );
}
