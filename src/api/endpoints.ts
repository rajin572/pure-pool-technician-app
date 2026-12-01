/**
 * Backend paths, relative to EXPO_PUBLIC_API_URL (`{host}/api/v1`).
 * Contract: ../project-docs/05-delivery/endpoints.md (App column TA). Methods and body fields live in the *Api.ts files.
 */
export const ENDPOINTS = {
  // auth (public)
  login: "auth/login",
  forgotPassword: "auth/forgot-password",
  verifyResetCode: "auth/verify-reset-code",
  resetPassword: "auth/reset-password",
  refresh: "auth/refresh",

  // auth (signed in)
  logout: "auth/logout",
  me: "auth/me",
  changePassword: "auth/change-password",
  deletionRequest: "auth/me/deletion-request",

  // technician
  technicianHome: "technician/home",
  technicianLocation: "technician/location",

  // catalog
  fieldCatalog: "catalog/field",

  // pools and equipment
  pools: "pools",
  equipment: "equipment",
  equipmentItem: (id: string) => `equipment/${id}`,
  equipmentReplace: (id: string) => `equipment/${id}/replace`,
  poolCorrections: (poolId: string) => `pools/${poolId}/corrections`,

  // visits
  visits: "visits",
  visit: (id: string) => `visits/${id}`,
  visitStatus: (id: string) => `visits/${id}/status`,
  visitReportDraft: (id: string) => `visits/${id}/report/draft`,
  visitReport: (id: string) => `visits/${id}/report`,
  visitCompleteInstallation: (id: string) => `visits/${id}/complete-installation`,
  scheduleCalendar: "schedule/calendar",
  route: (technicianId: string) => `routes/${technicianId}`,

  // incidents
  incidents: "incidents",

  // chat
  conversations: "conversations",
  conversationMessages: (id: string) => `conversations/${id}/messages`,
  conversationRead: (id: string) => `conversations/${id}/read`,

  // quotes
  quotes: "quotes",

  // files
  uploads: "uploads",

  // notifications
  notifications: "notifications",
  notificationsUnreadCount: "notifications/unread-count",
  notificationsReadAll: "notifications/read-all",
  notificationRead: (id: string) => `notifications/${id}/read`,
} as const;
