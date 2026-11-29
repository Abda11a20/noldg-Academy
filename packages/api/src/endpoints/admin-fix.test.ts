import { expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { z } from "zod";
import { API_BASE_URL } from "../constants/http";
import { request } from "../http/client";
import { nodeServer } from "../mocks/node";
import { reviewTeacherApplication, resubmitTeacherApplication } from "./admin";

it("preserves rejection history when a teacher resubmits", async () => {
  const rejectionReason = "Please add more teaching details";
  await reviewTeacherApplication("application-1", "rejected", rejectionReason);
  const body = new FormData();
  body.set("name", "Salma Hassan");
  body.set("email", "teacher-pending@example.test");
  body.set("phone", "+201000000001");
  body.set("bio", "Updated teaching biography");
  body.set("offerings", JSON.stringify([{ trackId: "track-1", subjectId: "subject-1" }]));

  const application = await resubmitTeacherApplication(body, {
    id: "teacher-id",
    name: "Salma Hassan",
    email: "teacher-pending@example.test",
  });

  expect(application.status).toBe("pending");
  expect(application.rejectionReason).toBe(rejectionReason);
  expect(application.statusHistory).toContainEqual(
    expect.objectContaining({ status: "rejected", reason: rejectionReason }),
  );
});

it("covers invalid and missing administrative mock requests", async () => {
  const failures = [
    request("academic/tracks", z.unknown(), { method: "POST", body: {} }),
    request("academic/tracks/missing", z.unknown(), { method: "PATCH", body: {} }),
    request("academic/subjects", z.unknown(), { method: "POST", body: {} }),
    request("academic/subjects/missing", z.unknown(), { method: "PATCH", body: {} }),
    request("academic/tracks/missing/subjects", z.unknown(), {
      method: "POST",
      body: { subjectId: "missing" },
    }),
    request("teachers/applications/missing", z.unknown()),
    request("teachers/applications/missing/approve", z.unknown(), { method: "POST" }),
    request("teachers/applications/application-1/reject", z.unknown(), {
      method: "POST",
      body: {},
    }),
    request("users/missing/status", z.unknown(), { method: "PATCH", body: { status: "active" } }),
    request("users/teacher-id/status", z.unknown(), { method: "PATCH", body: {} }),
  ];
  const results = await Promise.allSettled(failures);
  expect(results.every((result) => result.status === "rejected")).toBe(true);
  await expect(request("academic/tracks?page=0&limit=0", z.unknown())).resolves.toMatchObject({
    page: 1,
    pageSize: 1,
  });
  await expect(request("teachers/applications?status=missing", z.unknown())).resolves.toMatchObject(
    {
      items: [],
      total: 0,
    },
  );
});

it("returns forbidden when the live academic access capability is disabled", async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_ADMIN_ACADEMIC_ACCESS", "false");
  vi.resetModules();
  try {
    const liveAdminApi = await import("./admin");
    await expect(
      liveAdminApi.listTracks({ page: 1, pageSize: 10, search: "", filters: {} }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
  } finally {
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});

it("maps legacy track filters and filters live teacher accounts locally when server filters are off", async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_ADMIN_SEARCH_PAGINATION", "false");
  vi.resetModules();
  let capturedTrackUrl: URL | undefined;
  let capturedUsersUrl: URL | undefined;
  nodeServer.use(
    http.get(`${API_BASE_URL}/academic/tracks`, ({ request: req }) => {
      capturedTrackUrl = new URL(req.url);
      return HttpResponse.json({
        data: [
          {
            _id: "track-azhar-1",
            system: "al_azhar",
            stage: "preparatory",
            grade: 1,
            name: "First Prep Azhar",
            isActive: true,
          },
        ],
      });
    }),
    http.get(`${API_BASE_URL}/users`, ({ request: req }) => {
      capturedUsersUrl = new URL(req.url);
      return HttpResponse.json({
        data: [
          { _id: "stu-1", name: "Student", email: "s@e.com", roles: "student", status: "active" },
          {
            _id: "t-1",
            name: "Active Teacher",
            email: "a@e.com",
            roles: "teacher",
            status: "active",
          },
          {
            _id: "t-2",
            name: "Suspended",
            email: "x@e.com",
            roles: "teacher",
            status: "suspended",
          },
        ],
        pagination: { page: 1, limit: 100, total: 3 },
      });
    }),
  );
  try {
    const adminApi = await import("./admin");
    const defaultState = { page: 1, pageSize: 10, search: "", filters: {} };
    const tracks = await adminApi.listTracks(defaultState, {
      system: "azhar",
      stage: "prep",
      grade: "1",
      active: "true",
      empty: "",
    });
    expect([
      capturedTrackUrl?.searchParams.get("system"),
      capturedTrackUrl?.searchParams.get("stage"),
      tracks.items[0]?.id,
    ]).toEqual(["al_azhar", "preparatory", "track-azhar-1"]);

    const active = await adminApi.listTeacherAccounts(
      { ...defaultState, search: "active" },
      "active",
    );
    expect([capturedUsersUrl?.searchParams.get("role"), active.items[0]?.id]).toEqual([
      null,
      "t-1",
    ]);
    const suspended = await adminApi.listTeacherAccounts(defaultState, "suspended");
    expect(suspended.items.map((item) => item.id)).toEqual(["t-2"]);
  } finally {
    nodeServer.resetHandlers();
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
