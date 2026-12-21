import { handleTransferProblem } from './_lib/handlers.ts';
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
    const result = await handleTransferProblem(body);
    sendJson(res, result.status, result.body);
  } catch (err) {
    if (err instanceof PayloadParseError) {
      sendJson(res, err.status, { error: err.message, retryable: false });
      return;
    }
    console.error('[TraceMind Vercel /api/transfer-problem]', err);
    sendJson(res, 500, {
      error: 'Could not generate a similar problem right now. Please try again.',
      retryable: true,
    });
  }
}
