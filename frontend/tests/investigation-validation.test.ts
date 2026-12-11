import { describe, expect, it } from "vitest"

import {
  parseManualLogs,
  validateLogFile,
  validateIterations,
  validateNoiseCount,
  MAX_FILE_SIZE,
  MAX_LOG_COUNT,
} from "../src/components/investigation/validation"

import {
  INCIDENT_SCENARIOS,
} from "../src/components/investigation/scenarios"

describe("Manual log validation", () => {
  it("accepts a JSON array", () => {
    expect(
      parseManualLogs('[{"service":"database"}]'),
    ).toHaveLength(1)
  })

  it("accepts a logs wrapper", () => {
    expect(
      parseManualLogs('{"logs":[{"service":"api"}]}'),
    ).toHaveLength(1)
  })

  it("rejects empty input", () => {
    expect(() => parseManualLogs("")).toThrow()
  })

  it("rejects whitespace input", () => {
    expect(() => parseManualLogs("   ")).toThrow()
  })

  it("rejects malformed JSON", () => {
    expect(() => parseManualLogs("{invalid")).toThrow()
  })

  it("rejects empty arrays", () => {
    expect(() => parseManualLogs("[]")).toThrow()
  })

  it("rejects invalid wrapper", () => {
    expect(
      () => parseManualLogs('{"data":[]}'),
    ).toThrow()
  })

  it("rejects extra wrapper fields", () => {
    expect(
      () => parseManualLogs('{"logs":[{}],"extra":true}'),
    ).toThrow()
  })

  it("rejects null input", () => {
    expect(() => parseManualLogs("null")).toThrow()
  })

  it("preserves invalid entries for backend validation", () => {
    expect(
      parseManualLogs('[null,123,{"service":"api"}]'),
    ).toHaveLength(3)
  })

  it("accepts the maximum batch size", () => {
    const input = JSON.stringify(
      Array.from({ length: MAX_LOG_COUNT }, () => ({})),
    )

    expect(parseManualLogs(input)).toHaveLength(
      MAX_LOG_COUNT,
    )
  })

  it("rejects oversized batches", () => {
    const input = JSON.stringify(
      Array.from({ length: MAX_LOG_COUNT + 1 }, () => ({})),
    )

    expect(() => parseManualLogs(input)).toThrow()
  })
})

describe("File validation", () => {
  it("accepts JSON files", () => {
    expect(() =>
      validateLogFile({
        name: "logs.json",
        size: 100,
      }),
    ).not.toThrow()
  })

  it("accepts uppercase JSON extensions", () => {
    expect(() =>
      validateLogFile({
        name: "logs.JSON",
        size: 100,
      }),
    ).not.toThrow()
  })

  it("rejects unsupported extensions", () => {
    expect(() =>
      validateLogFile({
        name: "logs.csv",
        size: 100,
      }),
    ).toThrow()
  })

  it("rejects empty files", () => {
    expect(() =>
      validateLogFile({
        name: "logs.json",
        size: 0,
      }),
    ).toThrow()
  })

  it("accepts the maximum file size", () => {
    expect(() =>
      validateLogFile({
        name: "logs.json",
        size: MAX_FILE_SIZE,
      }),
    ).not.toThrow()
  })

  it("rejects oversized files", () => {
    expect(() =>
      validateLogFile({
        name: "logs.json",
        size: MAX_FILE_SIZE + 1,
      }),
    ).toThrow()
  })
})

describe("Investigation configuration", () => {
  it.each([1, 3, 10])(
    "accepts iteration count %s",
    (value) => {
      expect(() =>
        validateIterations(value),
      ).not.toThrow()
    },
  )

  it.each([0, -1, 11, 1.5, NaN, Infinity])(
    "rejects iteration count %s",
    (value) => {
      expect(() =>
        validateIterations(value),
      ).toThrow()
    },
  )

  it.each([0, 20, 1000])(
    "accepts noise count %s",
    (value) => {
      expect(() =>
        validateNoiseCount(value),
      ).not.toThrow()
    },
  )

  it.each([-1, 1001, 1.5, NaN, Infinity])(
    "rejects noise count %s",
    (value) => {
      expect(() =>
        validateNoiseCount(value),
      ).toThrow()
    },
  )
})

describe("Incident scenarios", () => {
  it("defines five supported scenarios", () => {
    expect(INCIDENT_SCENARIOS).toHaveLength(5)
  })

  it("does not contain duplicate scenario IDs", () => {
    const ids = INCIDENT_SCENARIOS.map(
      (scenario) => scenario.id,
    )

    expect(new Set(ids).size).toBe(ids.length)
  })
})