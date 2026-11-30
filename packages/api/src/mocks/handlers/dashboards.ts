import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../../constants/http";
import { TeacherDashboardPeriodSchema } from "../../contracts/dashboards";
import { buildMockTeacherDashboard, MOCK_STUDENT_DASHBOARD_EMPTY } from "../fixtures/dashboards";
import { mockActiveStudentSession } from "../state";
import { getMockAdminDashboardState, getMockStudentDashboardState } from "./dashboards-store";

export const dashboardHandlers = [
  http.get(`${API_BASE_URL}/dashboard/student`, () => {
    if (mockActiveStudentSession.isNewlyRegistered) {
      return HttpResponse.json({
        ...MOCK_STUDENT_DASHBOARD_EMPTY,
        profile: {
          ...MOCK_STUDENT_DASHBOARD_EMPTY.profile,
          name: mockActiveStudentSession.name ?? MOCK_STUDENT_DASHBOARD_EMPTY.profile.name,
        },
      });
    }
    return HttpResponse.json(getMockStudentDashboardState());
  }),
  http.get(`${API_BASE_URL}/dashboard/teacher`, ({ request }) => {
    const url = new URL(request.url);
    const courseId = url.searchParams.get("courseId") || null;
    const rawPeriod = url.searchParams.get("period") ?? "7d";
    const parsedPeriod = TeacherDashboardPeriodSchema.safeParse(rawPeriod);
    const period = parsedPeriod.success ? parsedPeriod.data : "7d";
    return HttpResponse.json(buildMockTeacherDashboard(courseId, period));
  }),
  http.get(`${API_BASE_URL}/dashboard/admin`, () =>
    HttpResponse.json(getMockAdminDashboardState()),
  ),
];
