export const USER_ROLE_VALUES = ["USER", "WRITER", "EDITOR", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLE_VALUES)[number];

export const UserRole = {
  USER: "USER",
  WRITER: "WRITER",
  EDITOR: "EDITOR",
  ADMIN: "ADMIN",
} as const satisfies Record<UserRole, UserRole>;
