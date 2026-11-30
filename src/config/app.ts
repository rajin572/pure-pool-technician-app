/** App-wide settings. */
export const appConfig = {
  name: "PurePool",
  tagline: "Welcome",

  /** Backend issues a 15-minute access token + a rotating refresh token: a 401 triggers POST auth/refresh once,
   *  then the request is replayed (see src/api/baseApi.ts). */
  useRefreshToken: true,

  otpLength: 6,
  /** Backend rule for register / reset / change password: 10-72 characters */
  minPasswordLength: 10,
  maxPasswordLength: 72,
} as const;
