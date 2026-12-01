import { expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../../constants/http";
import { nodeServer } from "../../mocks/node";
import { listBrowseTeachers, getBrowseTeacher } from "./browse";

it("serves browse list pages from the mock handler using track and subject filters", async () => {
  const result = await listBrowseTeachers({
    page: 1,
    pageSize: 4,
    q: "",
    trackId: "track-secondary-1",
    subjectId: "subject-math",
    minRating: 3,
    hasFreeLessons: true,
    sort: "rating",
  });
  expect(result.items.length).toBeGreaterThan(0);
  expect(result.items.every((teacher) => teacher.hasFreeLessons)).toBe(true);
  expect(result.serverNow).toBe("2026-11-26T05:00:00.000Z");
});

it("loads a target teacher detail and normalizes a missing teacher response", async () => {
  const teacher = await getBrowseTeacher("browse-teacher-1");
  expect(teacher.courses[0]?.products[0]?.pricing.priceNow).toBeGreaterThan(0);
  await expect(getBrowseTeacher("missing-teacher")).rejects.toMatchObject({ status: 404 });
});

it("rejects an empty detail identifier before sending a request", async () => {
  await expect(getBrowseTeacher(" ")).rejects.toMatchObject({ status: 400 });
});

it("supports an unfiltered list request and search with each server sort", async () => {
  const unfiltered = await listBrowseTeachers();
  expect(unfiltered.items.length).toBeGreaterThan(0);
  const missing = await listBrowseTeachers({ q: "no matching teacher", sort: "newest" });
  expect(missing.items).toEqual([]);
  const byRating = await listBrowseTeachers({ q: "", sort: "rating" });
  const ascending = await listBrowseTeachers({ q: "", sort: "priceAsc" });
  const descending = await listBrowseTeachers({ q: "", sort: "priceDesc" });
  expect(byRating.items.length).toBeGreaterThan(1);
  expect(ascending.items.length).toBeGreaterThan(0);
  expect(descending.items.length).toBeGreaterThan(0);
});

it("sends full filters and reads courses/canRate in live mode", async () => {
  vi.resetModules();
  vi.stubEnv("VITE_API_MODE", "live");
  const liveTeacher = {
    id: "live-teacher-1",
    name: "Mr. Khaled",
    photoUrl: "https://res.cloudinary.com/demo/image/upload/t1.jpg",
    bioExcerpt: "Physics specialist",
    subjects: [{ id: "sub-1", name: "Physics" }],
    ratingAverage: 4.8,
    ratingCount: 6,
    startingPrice: 120,
    hasFreeLessons: true,
    createdAt: "2026-10-01T10:00:00.000Z",
  };
  nodeServer.use(
    http.get(`${API_BASE_URL}/teachers`, ({ request }) => {
      const url = new URL(request.url);
      expect(url.searchParams.get("subjectId")).toBe("sub-1");
      expect(url.searchParams.get("sort")).toBe("priceAsc");
      return HttpResponse.json({
        items: [liveTeacher],
        page: 1,
        pageSize: 12,
        total: 1,
        serverNow: "2026-11-30T10:00:00.000Z",
      });
    }),
    http.get(`${API_BASE_URL}/teachers/live-teacher-1`, () =>
      HttpResponse.json({
        ...liveTeacher,
        bio: "Full physics bio",
        canRate: true,
        courses: [],
        serverNow: "2026-11-30T10:00:00.000Z",
      }),
    ),
  );
  try {
    const liveBrowse = await import("./browse");
    const list = await liveBrowse.listBrowseTeachers({
      subjectId: "sub-1",
      minRating: 4,
      hasFreeLessons: true,
      sort: "priceAsc",
    });
    expect(list.items[0]?.startingPrice).toBe(120);
    const detail = await liveBrowse.getBrowseTeacher("live-teacher-1");
    expect(detail.canRate).toBe(true);
  } finally {
    nodeServer.resetHandlers();
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
