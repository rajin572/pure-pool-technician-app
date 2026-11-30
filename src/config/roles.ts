/** Backend roles (backend_purepool/src/models/accounts.model.js). */
export type Role = "CUSTOMER" | "TECHNICIAN" | "BACK_OFFICE" | "MANAGER" | "ADMIN";

/** The only role allowed to use this app. The backend accepts any role at login, so the app checks it. */
export const APP_ROLE: Role = "TECHNICIAN";

export const isAllowedRole = (role?: string | null) => role === APP_ROLE;
