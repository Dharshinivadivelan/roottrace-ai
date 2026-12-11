import {
  describe,
  expect,
  it,
} from "vitest"

import {
  ROUTES,
} from "../src/routes/paths"

import {
  NAVIGATION_GROUPS,
  NAVIGATION_ITEMS,
  getNavigationItem,
} from "../src/routes/navigation"

describe("Application navigation", () => {
  it("defines 13 application routes", () => {
    expect(Object.keys(ROUTES)).toHaveLength(13)
  })

  it("defines four navigation groups", () => {
    expect(NAVIGATION_GROUPS).toHaveLength(4)
  })

  it("includes all 13 navigation items", () => {
    expect(NAVIGATION_ITEMS).toHaveLength(13)
  })

  it("does not contain duplicate route paths", () => {
    const paths = NAVIGATION_ITEMS.map(
      (item) => item.path,
    )

    expect(new Set(paths).size).toBe(paths.length)
  })

  it("does not contain duplicate navigation titles", () => {
    const titles = NAVIGATION_ITEMS.map(
      (item) => item.title,
    )

    expect(new Set(titles).size).toBe(titles.length)
  })

  it("uses the root path for overview", () => {
    expect(ROUTES.overview).toBe("/")
  })

  it("resolves the overview navigation item", () => {
    expect(
      getNavigationItem("/"),
    )?.toMatchObject({
      title: "Overview",
    })
  })

  it("resolves investigation navigation", () => {
    expect(
      getNavigationItem("/investigation")?.title,
    ).toBe("Investigation")
  })

  it("resolves AI agent navigation", () => {
    expect(
      getNavigationItem("/agents")?.title,
    ).toBe("AI Agents")
  })

  it("resolves settings navigation", () => {
    expect(
      getNavigationItem("/settings")?.title,
    ).toBe("Settings")
  })

  it("returns undefined for unknown paths", () => {
    expect(
      getNavigationItem("/unknown"),
    ).toBeUndefined()
  })

  it("provides navigation descriptions", () => {
    expect(
      NAVIGATION_ITEMS.every(
        (item) => item.description.trim().length > 0,
      ),
    ).toBe(true)
  })

  it("provides navigation icons", () => {
    expect(
      NAVIGATION_ITEMS.every(
        (item) => Boolean(item.icon),
      ),
    ).toBe(true)
  })

  it("includes every configured route in navigation", () => {
    const navigationPaths = NAVIGATION_ITEMS.map(
      (item) => item.path,
    )

    for (const path of Object.values(ROUTES)) {
      expect(navigationPaths).toContain(path)
    }
  })
})