export const HEALTH_SCHEMA_VERSION = 1 as const;

export type ServiceName = "control-server" | "local-runner";

export type HealthReport = Readonly<{
  schemaVersion: typeof HEALTH_SCHEMA_VERSION;
  service: ServiceName;
  status: "ok";
}>;

export function createHealthReport(service: ServiceName): HealthReport {
  return {
    schemaVersion: HEALTH_SCHEMA_VERSION,
    service,
    status: "ok",
  };
}
