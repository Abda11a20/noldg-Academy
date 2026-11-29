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

it("falls back to legacy application scan, review, and resubmit when teacherApplicationsApi is off", async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_TEACHER_APPLICATIONS_API", "false");
  vi.resetModules();
  const app = {
    id: "app-legacy-2",
    userId: { id: "t-1", name: "Salma", email: "s@e.com", phone: "+20100" },
    bio: "Teacher bio",
    approvalStatus: "pending",
    createdAt: "2026-11-20T12:00:00.000Z",
    offerings: [],
  };
  let status = "pending";
  nodeServer.use(
    http.get(`${API_BASE_URL}/teachers/applications`, ({ request: req }) => {
      const url = new URL(req.url);
      const page = Number(url.searchParams.get("page") ?? 1);
      const match = url.searchParams.get("status") === status;
      return HttpResponse.json({
        data: match ? [{ ...app, id: page === 1 ? "other" : app.id, approvalStatus: status }] : [],
        pagination: { page, limit: 1, total: match ? 2 : 0 },
      });
    }),
    http.patch(`${API_BASE_URL}/teachers/applications/:id/review`, () => {
      status = "approved";
      return HttpResponse.json({ data: { ...app, userId: "t-1", approvalStatus: "approved" } });
    }),
    http.post(`${API_BASE_URL}/teachers/applications`, async ({ request: req }) => {
      const form = await req.formData();
      expect(form.get("name")).toBeNull();
      expect(form.get("bio")).toBe("Updated bio");
      return HttpResponse.json({ data: app });
    }),
  );
  try {
    const adminApi = await import("./admin");
    expect((await adminApi.getTeacherApplication("app-legacy-2")).id).toBe("app-legacy-2");
    await expect(adminApi.getTeacherApplication("missing")).rejects.toMatchObject({ status: 404 });
    expect((await adminApi.reviewTeacherApplication("app-legacy-2", "approved")).status).toBe(
      "approved",
    );
    const form = new FormData();
    form.set("name", "Salma");
    form.set("email", "s@e.com");
    form.set("phone", "+20100");
    form.set("bio", "Updated bio");
    form.set("offerings", JSON.stringify([{ trackId: "t1", subjectId: "s1" }]));
    form.set("image", new File(["img"], "a.png", { type: "image/png" }));
    expect(
      (
        await adminApi.resubmitTeacherApplication(form, {
          id: "t-1",
          name: "Salma",
          email: "s@e.com",
        })
      ).id,
    ).toBe("app-legacy-2");
  } finally {
    nodeServer.resetHandlers();
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
