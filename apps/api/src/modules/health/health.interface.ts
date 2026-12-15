export interface IHealthStatus {
  status: "ok" | "degraded";
  database: "ok" | "unreachable";
  uptimeSeconds: number;
}
