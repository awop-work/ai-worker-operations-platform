import { createControlServerHealth } from "@/src/control-server/health";
import type { HealthReport } from "@/src/awop-protocol/health";
import { toSafeConfigurationMessage } from "@/src/shared/runtime-configuration";

export const dynamic = "force-dynamic";

export function GET(): Response {
  try {
    const report: HealthReport = createControlServerHealth(process.env);

    return Response.json(report);
  } catch (error: unknown) {
    return Response.json(
      { error: toSafeConfigurationMessage(error) },
      { status: 500 },
    );
  }
}
