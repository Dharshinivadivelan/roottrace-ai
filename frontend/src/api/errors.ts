export type ApiErrorCode =
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "REQUEST_CANCELLED"
  | "HTTP_ERROR"
  | "INVALID_RESPONSE"
  | "VALIDATION_ERROR"

export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly status: number | null
  readonly details: unknown

  constructor(
    message: string,
    code: ApiErrorCode,
    status: number | null = null,
    details: unknown = null,
  ) {
    super(message)

    this.name = "ApiError"
    this.code = code
    this.status = status
    this.details = details
  }
}

export function getApiErrorMessage(
  error: unknown,
): string {
  if (error instanceof ApiError) {
    return error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return "An unexpected error occurred."
}

export function getHttpErrorMessage(
  status: number,
): string {
  switch (status) {
    case 400:
      return "Invalid request. Please check the submitted data."

    case 401:
      return "Authentication is required."

    case 403:
      return "Access denied."

    case 404:
      return "The requested resource was not found."

    case 413:
      return "The uploaded file exceeds the allowed size."

    case 415:
      return "Unsupported file format. Please upload a JSON file."

    case 422:
      return "Request validation failed. Please check the input."

    case 429:
      return "Too many requests. Please try again later."

    case 500:
      return "The backend encountered an internal error."

    case 503:
      return "The investigation service is currently unavailable."

    default:
      return `Request failed with HTTP status ${status}.`
  }
}