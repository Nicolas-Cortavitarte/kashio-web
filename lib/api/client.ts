import type { ApiErrorPayload, ApiQueryParams } from "./types";

const API_BASE_PATH = "/api/v1";

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: string[];

  constructor(
    status: number,
    message: string,
    options?: { code?: string; details?: string[] }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = options?.code;
    this.details = options?.details;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isRateLimited(): boolean {
    return this.status === 429;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function getFallbackMessage(status: number): string {
  switch (status) {
    case 400:
      return "Los datos enviados no son válidos.";
    case 401:
      return "Tu sesión no es válida o ha expirado.";
    case 403:
      return "No tienes permisos para realizar esta acción.";
    case 404:
      return "No encontramos el recurso solicitado.";
    case 409:
      return "La operación entra en conflicto con los datos actuales.";
    case 429:
      return "Demasiados intentos seguidos. Espera un momento e intenta nuevamente.";
    default:
      if (status >= 500) {
        return "El servidor no está disponible en este momento. Intenta nuevamente.";
      }
      return "Ocurrió un error inesperado al comunicarse con el servidor.";
  }
}

function extractErrorInfo(
  status: number,
  payload: ApiErrorPayload | null
): { message: string; code?: string; details?: string[] } {
  if (!payload) {
    return { message: getFallbackMessage(status) };
  }

  const rawMessage = payload.message;
  if (Array.isArray(rawMessage) && rawMessage.length > 0) {
    return {
      message: rawMessage[0],
      code: payload.error,
      details: rawMessage,
    };
  }

  if (typeof rawMessage === "string" && rawMessage.trim().length > 0) {
    return {
      message: rawMessage,
      code: payload.error,
    };
  }

  return {
    message: getFallbackMessage(status),
    code: payload.error,
  };
}

export function buildQueryString(params?: ApiQueryParams): string {
  if (!params) return "";

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }
    searchParams.set(key, String(value));
  }

  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : "";
}

interface RequestOptions extends Omit<RequestInit, "body" | "credentials"> {
  body?: unknown;
  query?: ApiQueryParams;
}

async function parseJsonSafely<T>(response: Response): Promise<T | null> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return null;
  }

  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, query, headers, ...rest } = options;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_PATH}${normalizedPath}${buildQueryString(query)}`;

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }

  const hasBody = body !== undefined;
  if (hasBody && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers: requestHeaders,
      body: hasBody ? JSON.stringify(body) : undefined,
      credentials: "include",
    });
  } catch {
    throw new ApiError(
      0,
      "No pudimos conectarnos en este momento. Revisa tu conexión a internet e intenta nuevamente."
    );
  }

  if (!response.ok) {
    const errorPayload = await parseJsonSafely<ApiErrorPayload>(response);
    const { message, code, details } = extractErrorInfo(
      response.status,
      errorPayload
    );
    throw new ApiError(response.status, message, { code, details });
  }

  if (response.status === 204 || response.headers.get("content-length") === "0") {
    return undefined as T;
  }

  const data = await parseJsonSafely<T>(response);
  return (data ?? undefined) as T;
}

export const api = {
  get: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};
