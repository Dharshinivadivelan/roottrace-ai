import { describe, expect, it } from "vitest"

import { getStatusConfig } from "../src/lib/status-config"

describe("Investigation status configuration", () => {
    it("identifies healthy systems", () => {
        expect(getStatusConfig("HEALTHY").tone).toBe("success")
    })

    it("identifies failures", () => {
        expect(getStatusConfig("FAILED").tone).toBe("danger")
    })

    it("identifies partial investigations", () => {
        expect(getStatusConfig("PARTIAL").tone).toBe("warning")
    })

    it("does not treat supported hypotheses as confirmed", () => {
        expect(getStatusConfig("SUPPORTED")).toEqual({
            label: "Evidence Supported",
            tone: "info",
        })
    })

    it("handles unavailable ML models", () => {
        expect(
            getStatusConfig("MODEL_UNAVAILABLE").tone,
        ).toBe("warning")
    })

    it("handles unknown statuses", () => {
        expect(getStatusConfig("NEW_STATUS")).toEqual({
            label: "NEW STATUS",
            tone: "neutral",
        })
    })

    it("normalizes lowercase statuses", () => {
        expect(getStatusConfig("healthy").tone).toBe("success")
    })

    it("handles surrounding whitespace", () => {
        expect(getStatusConfig("  FAILED  ").tone).toBe("danger")
    })

    it("handles missing statuses", () => {
        expect(getStatusConfig(undefined).label).toBe("Unknown")
    })

    it("handles null statuses", () => {
        expect(getStatusConfig(null).tone).toBe("neutral")
    })

    it("handles empty statuses", () => {
        expect(getStatusConfig("").label).toBe("Unknown")
    })

    it("handles inherited object property names safely", () => {
        expect(getStatusConfig("constructor").tone).toBe("neutral")
    })
})