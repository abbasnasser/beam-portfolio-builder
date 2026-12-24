import "server-only";
import { prisma } from "@/lib/db";

export type AuditInput = {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  // Before and after values for changed fields. Never secrets or tokens.
  metadata?: Record<string, string | number | boolean | null>;
};

export async function recordAudit(input: AuditInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: input.metadata ?? undefined,
    },
  });
}
