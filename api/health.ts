import { handleHealth } from './_lib/handlers.ts';
import {
  allowMethods,
  sendJson,
  type ServerlessRequest,
  type ServerlessResponse,
} from './_lib/http.ts';

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse,
): Promise<void> {
  if (!allowMethods(req, res, ['GET'])) return;
  const result = handleHealth();
  sendJson(res, result.status, result.body);
}
