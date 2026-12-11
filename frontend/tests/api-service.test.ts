import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import {
  apiGet,
  apiPost,
  apiUpload,
} from "../src/api/client"

import {
  validateMaxIterations,
  validateNoiseCount,
  validateUploadFile,
  investigateLogs,
  investigateScenario,
} from "../src/api/investigation.service"

import {
  validateAgentStatus,
  validateIntegratedInvestigation,
  validateExternalResponse,
} from "../src/api/validators"

import {
  getHttpErrorMessage,
} from "../src/api/errors"

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("API HTTP client", () => {
  it("handles successful GET requests", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({ status: "AVAILABLE" }),
      ),
    )

    const result = await apiGet("/agents/status")

    expect(result).toEqual({
      status: "AVAILABLE",
    })
  })

  it("serializes POST request bodies", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ status: "SUCCESS" }),
    )

    vi.stubGlobal("fetch", fetchMock)

    await apiPost("/test", {
      logs: [],
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ logs: [] }),
      }),
    )
  })

  it("does not manually set multipart content type", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ status: "SUCCESS" }),
    )

    vi.stubGlobal("fetch", fetchMock)

    const form = new FormData()

    form.append("file", new Blob(["[]"]), "logs.json")

    await apiUpload("/test", form)

    const options = fetchMock.mock.calls[0][1]

    expect(options.body).toBe(form)

    expect(
      options.headers.has("Content-Type"),
    ).toBe(false)
  })

  it("handles HTTP errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { detail: "Not found" },
          { status: 404 },
        ),
      ),
    )

    await expect(
      apiGet("/missing"),
    ).rejects.toMatchObject({
      code: "HTTP_ERROR",
      status: 404,
    })
  })

  it("handles network errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(
        new TypeError("Failed to fetch"),
      ),
    )

    await expect(
      apiGet("/agents/status"),
    ).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    })
  })

  it("rejects invalid JSON responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("Invalid JSON"),
      ),
    )

    await expect(
      apiGet("/test"),
    ).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    })
  })

  it("handles cancelled requests", async () => {
    const controller = new AbortController()

    controller.abort()

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(
        new DOMException("Aborted", "AbortError"),
      ),
    )

    await expect(
      apiGet("/test", {
        signal: controller.signal,
      }),
    ).rejects.toMatchObject({
      code: "REQUEST_CANCELLED",
    })
  })

  it("handles request timeouts", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(
        (_url: string, options: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            const signal = options.signal!

            if (signal.aborted) {
              reject(signal.reason)
              return
            }

            signal.addEventListener(
              "abort",
              () => reject(signal.reason),
              { once: true },
            )
          }),
      ),
    )

    await expect(
      apiGet("/test", { timeout: 10 }),
    ).rejects.toMatchObject({
      code: "TIMEOUT",
    })
  })
})

describe("Investigation input validation", () => {
  it("accepts valid iteration counts", () => {
    expect(
      () => validateMaxIterations(3),
    ).not.toThrow()
  })

  it("rejects zero iterations", () => {
    expect(
      () => validateMaxIterations(0),
    ).toThrow()
  })

  it("rejects excessive iterations", () => {
    expect(
      () => validateMaxIterations(11),
    ).toThrow()
  })

  it("rejects fractional iterations", () => {
    expect(
      () => validateMaxIterations(2.5),
    ).toThrow()
  })

  it("accepts zero background logs", () => {
    expect(
      () => validateNoiseCount(0),
    ).not.toThrow()
  })

  it("rejects negative noise count", () => {
    expect(
      () => validateNoiseCount(-1),
    ).toThrow()
  })

  it("rejects excessive noise count", () => {
    expect(
      () => validateNoiseCount(1001),
    ).toThrow()
  })

  it("accepts valid JSON files", () => {
    const file = new File(
      ["[]"],
      "logs.json",
    )

    expect(
      () => validateUploadFile(file),
    ).not.toThrow()
  })

  it("accepts uppercase JSON extensions", () => {
    const file = new File(
      ["[]"],
      "logs.JSON",
    )

    expect(
      () => validateUploadFile(file),
    ).not.toThrow()
  })

  it("rejects unsupported files", () => {
    const file = new File(
      ["data"],
      "logs.csv",
    )

    expect(
      () => validateUploadFile(file),
    ).toThrow()
  })

  it("rejects empty files", () => {
    const file = new File(
      [],
      "logs.json",
    )

    expect(
      () => validateUploadFile(file),
    ).toThrow()
  })

  it("rejects oversized files", () => {
    const file = new File(
      [new Uint8Array(5 * 1024 * 1024 + 1)],
      "logs.json",
    )

    expect(
      () => validateUploadFile(file),
    ).toThrow()
  })

  it("rejects oversized log batches", async () => {
    await expect(
      investigateLogs(
        Array.from(
          { length: 10001 },
          () => ({}),
        ),
      ),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    })
  })

  it("rejects empty scenario names", async () => {
    await expect(
      investigateScenario(" "),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    })
  })
})

describe("API response validation", () => {
  it("rejects invalid agent status responses", () => {
    expect(
      () => validateAgentStatus({}),
    ).toThrow()
  })

  it("rejects invalid investigation responses", () => {
    expect(
      () => validateIntegratedInvestigation({}),
    ).toThrow()
  })

  it("accepts an external no-data response", () => {
    const response = {
      source: "external_logs",
      status: "NO_DATA",
      ingestion: {
        summary: {},
        rejected_logs: [],
      },
      investigation: null,
    }

    expect(
      validateExternalResponse(response).status,
    ).toBe("NO_DATA")
  })

  it("rejects successful responses without results", () => {
    expect(
      () =>
        validateExternalResponse({
          source: "external_logs",
          status: "SUCCESS",
          ingestion: {
            summary: {},
            rejected_logs: [],
          },
          investigation: null,
        }),
    ).toThrow()
  })
})

describe("HTTP error messages", () => {
  it("handles file size errors", () => {
    expect(
      getHttpErrorMessage(413),
    ).toContain("size")
  })

  it("handles unavailable services", () => {
    expect(
      getHttpErrorMessage(503),
    ).toContain("unavailable")
  })

  it("handles unknown HTTP errors", () => {
    expect(
      getHttpErrorMessage(418),
    ).toContain("418")
  })
})