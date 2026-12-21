import type { IncomingMessage, ServerResponse } from 'http';

export interface ServerlessRequest extends IncomingMessage {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

export interface ServerlessResponse extends ServerResponse {
  status?: (code: number) => ServerlessResponse;
  json?: (data: unknown) => void;
}

const MAX_BODY_BYTES = 6 * 1024 * 1024; // 6 MB safety cap for JSON + base64 photo payloads

export class PayloadParseError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'PayloadParseError';
    this.status = status;
  }
}

export function sendJson(res: ServerlessResponse, status: number, body: unknown): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const next = res.status(status);
    if (typeof next.json === 'function') {
      next.json(body);
      return;
    }
  }
  res.statusCode = status;
  res.end(JSON.stringify(body));
}

export function allowMethods(
  req: ServerlessRequest,
  res: ServerlessResponse,
  methods: string[],
): boolean {
  const method = (req.method ?? 'GET').toUpperCase();
  const allowed = [...methods, 'OPTIONS'].join(', ');
  if (method === 'OPTIONS') {
    res.setHeader('Allow', allowed);
    res.setHeader('Access-Control-Allow-Methods', allowed);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.statusCode = 200;
    res.end();
    return false;
  }
  if (!methods.includes(method)) {
    res.setHeader('Allow', methods.join(', '));
    sendJson(res, 405, {
      error: `Method ${method} not allowed.`,
      retryable: false,
    });
    return false;
  }
  return true;
}

export async function readJsonBody(req: ServerlessRequest): Promise<Record<string, unknown>> {
  const existing = req.body;
  if (existing !== undefined && existing !== null) {
    if (typeof existing === 'string') {
      if (!existing.trim()) return {};
      try {
        const parsed = JSON.parse(existing);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? (parsed as Record<string, unknown>)
          : {};
      } catch {
        throw new PayloadParseError('Invalid JSON request body.', 400);
      }
    }
    if (Buffer.isBuffer(existing)) {
      if (existing.length > MAX_BODY_BYTES) {
        throw new PayloadParseError(
          'Photo payload is too large. Please try a smaller image.',
          413,
        );
      }
      const text = existing.toString('utf8').trim();
      if (!text) return {};
      try {
        const parsed = JSON.parse(text);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? (parsed as Record<string, unknown>)
          : {};
      } catch {
        throw new PayloadParseError('Invalid JSON request body.', 400);
      }
    }
    if (typeof existing === 'object' && !Array.isArray(existing)) {
      return existing as Record<string, unknown>;
    }
    return {};
  }

  // Fallback stream reader for runtimes that do not pre-parse req.body
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  await new Promise<void>((resolve, reject) => {
    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(
          new PayloadParseError(
            'Photo payload is too large. Please try a smaller image.',
            413,
          ),
        );
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => resolve());
    req.on('error', (err) => reject(err));
  });

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    throw new PayloadParseError('Invalid JSON request body.', 400);
  }
}
