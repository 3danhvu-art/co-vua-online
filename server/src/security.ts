export type SecurityAudit =
  | { event: 'auth_rejected'; socketId: string }
  | { event: 'payload_rejected'; socketId: string; userId?: string; message: string }
  | { event: 'rate_limited'; socketId: string; userId: string; bucket: string }
  | { event: 'suspicious_activity'; socketId: string; userId: string; category: 'draw_offer_spam' | 'reconnect_scan' | 'move_scan' | 'queue_spam' | 'room_scan'; count: number };

export function audit(entry: SecurityAudit): void {
  console.warn(JSON.stringify({ security: true, at: Date.now(), ...entry }));
}

export function isObjectPayload(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function hasOnlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every((key) => allowed.includes(key));
}

export function validGameId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 128;
}

export function validSquare(value: unknown): value is string {
  return typeof value === 'string' && /^[a-h][1-8]$/.test(value);
}

export class RateLimiter {
  private readonly buckets = new Map<string, { start: number; count: number }>();

  allow(key: string, now: number, limit: number, windowMs: number): boolean {
    for (const [bucketKey, value] of this.buckets) {
      if (now - value.start >= windowMs) this.buckets.delete(bucketKey);
    }
    const current = this.buckets.get(key);
    if (!current) {
      this.buckets.set(key, { start: now, count: 1 });
      return true;
    }
    if (current.count >= limit) return false;
    current.count++;
    return true;
  }
}

export class WindowCounter {
  private readonly windows = new Map<string, number[]>();

  record(key: string, now: number, windowMs: number, threshold: number): number {
    const recent = (this.windows.get(key) ?? []).filter((at) => now - at <= windowMs);
    recent.push(now);
    this.windows.set(key, recent);
    return recent.length >= threshold ? recent.length : 0;
  }
}
