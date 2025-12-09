import type { ServiceHealth, ServiceConfig } from "../types";

export abstract class BaseAdapter {
  protected config: ServiceConfig;
  protected health: ServiceHealth;

  constructor(config: ServiceConfig) {
    this.config = config;
    this.health = {
      status: "offline",
      lastCheck: new Date(),
      capabilities: [],
    };
  }

  abstract initialize(): Promise<void>;
  abstract shutdown(): Promise<void>;
  abstract getHealth(): Promise<ServiceHealth>;

  isEnabled(): boolean {
    return this.config.enabled;
  }

  getConfig(): ServiceConfig {
    return this.config;
  }

  protected updateHealth(
    status: ServiceHealth["status"],
    message?: string,
    capabilities?: string[]
  ): void {
    this.health = {
      status,
      lastCheck: new Date(),
      message,
      capabilities: capabilities || this.health.capabilities,
    };
  }
}
