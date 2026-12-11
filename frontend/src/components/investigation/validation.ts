export const MAX_LOG_COUNT = 10_000

export const MAX_FILE_SIZE = 5 * 1024 * 1024

export function parseManualLogs(
  input: string,
): unknown[] {
  if (!input.trim()) {
    throw new Error("Enter application logs in JSON format.")
  }

  let parsed: unknown

  try {
    parsed = JSON.parse(input)
  } catch {
    throw new Error("Invalid JSON format. Check your input.")
  }

  let logs: unknown[]

  if (Array.isArray(parsed)) {
    logs = parsed
  } else if (
    typeof parsed === "object" &&
    parsed !== null &&
    "logs" in parsed &&
    Array.isArray(parsed.logs) &&
    Object.keys(parsed).length === 1
  ) {
    logs = parsed.logs
  } else {
    throw new Error(
      'Expected a JSON array or an object containing a "logs" array.',
    )
  }

  if (logs.length === 0) {
    throw new Error("Provide at least one log entry.")
  }

  if (logs.length > MAX_LOG_COUNT) {
    throw new Error(
      `Maximum ${MAX_LOG_COUNT} log entries are allowed.`,
    )
  }

  return logs
}

export function validateLogFile(
  file: Pick<File, "name" | "size">,
): void {
  if (!file.name.toLowerCase().endsWith(".json")) {
    throw new Error("Only JSON files are supported.")
  }

  if (file.size === 0) {
    throw new Error("The selected file is empty.")
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("File size must not exceed 5 MB.")
  }
}

export function validateIterations(
  value: number,
): void {
  if (
    !Number.isInteger(value) ||
    value < 1 ||
    value > 10
  ) {
    throw new Error(
      "Maximum iterations must be an integer between 1 and 10.",
    )
  }
}

export function validateNoiseCount(
  value: number,
): void {
  if (
    !Number.isInteger(value) ||
    value < 0 ||
    value > 1000
  ) {
    throw new Error(
      "Background log count must be between 0 and 1000.",
    )
  }
}