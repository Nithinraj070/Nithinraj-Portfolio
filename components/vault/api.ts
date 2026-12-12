export class VaultError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "VaultError";
    this.status = status;
  }
}

export async function vaultRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      credentials: "same-origin",
      headers:
        init?.body instanceof FormData
          ? init.headers
          : { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new VaultError(
      "Could not reach the certificate service. Check your connection and try again.",
      0,
    );
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof body?.error === "string"
        ? body.error
        : response.status === 503
          ? "The certificate vault is not configured yet."
          : response.status === 401
            ? "Your session has expired. Please sign in again."
            : "Something went wrong. Please try again.";
    throw new VaultError(message, response.status);
  }
  return body as T;
}
