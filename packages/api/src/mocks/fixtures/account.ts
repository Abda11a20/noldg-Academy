import type {
  AdminDeviceChangeRequest,
  AdminStudentDetail,
  RegisteredDevice,
} from "../../contracts/account";

export const ACCOUNT_PASSWORD_SCENARIOS = {
  wrongCurrent: "WrongPass!1",
  validCurrent: "CurrentPass!1",
} as const;

export const MOCK_STUDENT_DEVICES: readonly RegisteredDevice[] = [
  {
    id: "dev-mona-1",
    label: "Chrome on Windows",
    firstSeenAt: "2026-09-15T08:30:00.000Z",
    lastSeenAt: "2026-11-30T08:15:00.000Z",
    current: true,
  },
  {
    id: "dev-mona-2",
    label: "Chrome on Android",
    firstSeenAt: "2026-10-10T14:20:00.000Z",
    lastSeenAt: "2026-11-20T19:00:00.000Z",
    current: false,
  },
];

export const MOCK_ADMIN_STUDENTS: readonly AdminStudentDetail[] = [
  {
    id: "student-id",
    name: "Mona Ali",
    phone: "01011112222",
    parentPhone: "01099998888",
    status: "active",
    track: { id: "track-secondary-1", name: "First Secondary" },
    createdAt: "2026-09-01T09:00:00.000Z",
    devices: structuredClone(MOCK_STUDENT_DEVICES) as RegisteredDevice[],
    orderCounts: { total: 4, completed: 2, pending: 1, rejected: 1 },
  },
  {
    id: "student-youssef",
    name: "يوسف كريم",
    phone: "01122334455",
    parentPhone: "01155443322",
    status: "active",
    track: { id: "track-secondary-3", name: "Third Secondary" },
    createdAt: "2026-09-12T11:30:00.000Z",
    devices: [
      {
        id: "dev-youssef-1",
        label: "Chrome on Android",
        firstSeenAt: "2026-09-12T12:00:00.000Z",
        lastSeenAt: "2026-11-28T17:45:00.000Z",
        current: true,
      },
      {
        id: "dev-youssef-2",
        label: "Firefox on Windows",
        firstSeenAt: "2026-10-05T10:00:00.000Z",
        lastSeenAt: "2026-11-10T15:30:00.000Z",
        current: false,
      },
    ],
    orderCounts: { total: 3, completed: 3, pending: 0, rejected: 0 },
  },
  {
    id: "student-sara",
    name: "سارة محمود",
    phone: "01233445566",
    parentPhone: "01266554433",
    status: "suspended",
    track: { id: "track-prep-3", name: "Third Preparatory" },
    createdAt: "2026-10-02T08:15:00.000Z",
    devices: [
      {
        id: "dev-sara-1",
        label: "Safari on iPad",
        firstSeenAt: "2026-10-02T09:00:00.000Z",
        lastSeenAt: "2026-11-01T13:00:00.000Z",
        current: false,
      },
    ],
    orderCounts: { total: 1, completed: 0, pending: 0, rejected: 1 },
  },
  {
    id: "student-tarek",
    name: "Tarek Samir",
    phone: "01511223344",
    parentPhone: "01544332211",
    status: "active",
    track: { id: "track-secondary-2", name: "Second Secondary" },
    createdAt: "2026-10-20T16:40:00.000Z",
    devices: [],
    orderCounts: { total: 0, completed: 0, pending: 0, rejected: 0 },
  },
];

export const MOCK_DEVICE_CHANGE_REQUESTS: readonly AdminDeviceChangeRequest[] = [
  {
    id: "dcr-pending-1",
    status: "pending",
    reason: "تعطل هاتفي القديم واشتريت جهازًا جديدًا للدراسة.",
    rejectionReason: null,
    newDeviceLabel: "Safari on iPhone",
    requestedAt: "2026-11-29T18:00:00.000Z",
    decidedAt: null,
    replacedDeviceId: null,
    student: {
      id: "student-youssef",
      name: "يوسف كريم",
      phone: "01122334455",
    },
    currentDevices: [
      {
        id: "dev-youssef-1",
        label: "Chrome on Android",
        firstSeenAt: "2026-09-12T12:00:00.000Z",
        lastSeenAt: "2026-11-28T17:45:00.000Z",
        current: true,
      },
      {
        id: "dev-youssef-2",
        label: "Firefox on Windows",
        firstSeenAt: "2026-10-05T10:00:00.000Z",
        lastSeenAt: "2026-11-10T15:30:00.000Z",
        current: false,
      },
    ],
  },
  {
    id: "dcr-pending-conflict",
    status: "pending",
    reason: "Switched to a new laptop for classes.",
    rejectionReason: null,
    newDeviceLabel: "Edge on Windows",
    requestedAt: "2026-11-29T17:00:00.000Z",
    decidedAt: null,
    replacedDeviceId: null,
    student: {
      id: "student-id",
      name: "Mona Ali",
      phone: "01011112222",
    },
    currentDevices: structuredClone(MOCK_STUDENT_DEVICES) as RegisteredDevice[],
  },
  {
    id: "dcr-approved-1",
    status: "approved",
    reason: "Upgraded my tablet.",
    rejectionReason: null,
    newDeviceLabel: "Safari on iPad",
    requestedAt: "2026-11-20T10:00:00.000Z",
    decidedAt: "2026-11-20T12:30:00.000Z",
    replacedDeviceId: "dev-old-1",
    student: {
      id: "student-sara",
      name: "سارة محمود",
      phone: "01233445566",
    },
    currentDevices: [
      {
        id: "dev-sara-1",
        label: "Safari on iPad",
        firstSeenAt: "2026-10-02T09:00:00.000Z",
        lastSeenAt: "2026-11-01T13:00:00.000Z",
        current: false,
      },
    ],
  },
  {
    id: "dcr-rejected-1",
    status: "rejected",
    reason: "Using a friend's phone temporarily.",
    rejectionReason: "Device sharing is not permitted under academy policy.",
    newDeviceLabel: "Chrome on Android",
    requestedAt: "2026-11-15T14:00:00.000Z",
    decidedAt: "2026-11-15T16:15:00.000Z",
    replacedDeviceId: null,
    student: {
      id: "student-tarek",
      name: "Tarek Samir",
      phone: "01511223344",
    },
    currentDevices: [],
  },
];
