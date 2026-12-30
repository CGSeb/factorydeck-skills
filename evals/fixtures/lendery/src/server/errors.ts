export class AppError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const notFound = (what: string) => new AppError(404, "not_found", `${what} not found.`);
export const invalid = (message: string) => new AppError(400, "invalid", message);
export const conflict = (message: string) => new AppError(409, "conflict", message);

export function toResponse(error: unknown): Response {
  const known =
    error instanceof AppError
      ? error
      : new AppError(503, "unavailable", "Try again in a moment.");
  return Response.json(
    { error: { code: known.code, message: known.message } },
    { status: known.status },
  );
}
