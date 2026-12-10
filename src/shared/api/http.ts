import { z } from "zod";

export class HttpError extends Error {
  readonly status: number;
  readonly code: string | undefined;

  constructor(status: number, code: string | undefined) {
    super(`Le serveur a répondu ${status}${code ? ` (${code})` : ""}.`);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }
}

const ErrorBodySchema = z.object({ error: z.string() });

export async function http<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  const text = await response.text();
  const body: unknown = text === "" ? undefined : JSON.parse(text);

  if (!response.ok) {
    const parsed = ErrorBodySchema.safeParse(body);
    throw new HttpError(response.status, parsed.success ? parsed.data.error : undefined);
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    console.error(z.prettifyError(result.error));
    throw new Error("Réponse inattendue du serveur");
  }
  return result.data;
}
