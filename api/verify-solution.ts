import { handleVerifySolution } from './_lib/handlers.ts';
import {
  allowMethods,
  PayloadParseError,
  readJsonBody,
  sendJson,
  type ServerlessRequest,
  type ServerlessResponse,
} from './_lib/http.ts';

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse,
): Promise<void> {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    const body = await readJsonBody(req);
    const result = await handleVerifySolution(body);
    sendJson(res, result.status, result.body);
  } catch (err) {
    if (err instanceof PayloadParseError) {
      sendJson(res, err.status, { error: err.message, retryable: false });
      return;
    }
    console.error('[TraceMind Vercel /api/verify-solution]', err);
    sendJson(res, 500, {
      error: 'Could not verify your solution right now. Please try again.',
      retryable: true,
    });
  }
}
