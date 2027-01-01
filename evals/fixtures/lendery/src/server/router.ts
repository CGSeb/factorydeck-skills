import { AppError, notFound, toResponse } from "./errors.ts";
import { currentMember, type Me } from "./session.ts";

const MAX_BODY = 64 * 1024;

export type Context = {
  me: Me;
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
};
type Handler = (context: Context) => unknown;
type Route = { method: string; pattern: URLPattern; handler: Handler };

const routes: Route[] = [];

export function on(method: string, pathname: string, handler: Handler): void {
  routes.push({ method, pattern: new URLPattern({ pathname }), handler });
}

async function readBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_BODY) throw new AppError(413, "too_large", "Too much data.");
  if (text === "") return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError(400, "invalid", "The body is not valid JSON.");
  }
}

export async function handle(request: Request): Promise<Response> {
  try {
    const me = currentMember(request);
    const matching = routes.filter((route) => route.pattern.test(request.url));
    if (matching.length === 0) throw notFound("Page");
    const route = matching.find((candidate) => candidate.method === request.method);
    if (!route) throw new AppError(405, "method_not_allowed", "Method not allowed.");
    const result = route.handler({
      me,
      params: (route.pattern.exec(request.url)?.pathname.groups ?? {}) as Record<string, string>,
      query: new URL(request.url).searchParams,
      body: await readBody(request),
    });
    return result === undefined ? new Response(null, { status: 204 }) : Response.json(result);
  } catch (error) {
    return toResponse(error);
  }
}
