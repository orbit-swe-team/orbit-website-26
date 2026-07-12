import { relations, sql } from "drizzle-orm";
import {
  boolean,
  foreignKey,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { USER_ROLE_VALUES } from "../src/lib/user-roles";

const timestampConfig = { mode: "date", precision: 3 } as const;

export const userRoleEnum = pgEnum("UserRole", USER_ROLE_VALUES);

export const user = pgTable(
  "user",
  {
    id: text("id").notNull(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    emailVerified: boolean("emailVerified").default(false).notNull(),
    image: text("image"),
    role: userRoleEnum("role").default("USER").notNull(),
    dauthId: text("dauthId"),
    batch: text("batch"),
    passwordSetAt: timestamp("passwordSetAt", timestampConfig),
    createdAt: timestamp("createdAt", timestampConfig)
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updatedAt", timestampConfig)
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    primaryKey({ name: "user_pkey", columns: [table.id] }),
    index("user_role_idx").on(table.role),
    uniqueIndex("user_email_key").on(table.email),
    uniqueIndex("user_dauthId_key").on(table.dauthId),
  ],
);

export const session = pgTable(
  "session",
  {
    id: text("id").notNull(),
    expiresAt: timestamp("expiresAt", timestampConfig).notNull(),
    token: text("token").notNull(),
    createdAt: timestamp("createdAt", timestampConfig)
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updatedAt", timestampConfig)
      .notNull()
      .$onUpdate(() => new Date()),
    ipAddress: text("ipAddress"),
    userAgent: text("userAgent"),
    userId: text("userId").notNull(),
  },
  (table) => [
    primaryKey({ name: "session_pkey", columns: [table.id] }),
    index("session_userId_idx").on(table.userId),
    uniqueIndex("session_token_key").on(table.token),
    foreignKey({
      name: "session_userId_fkey",
      columns: [table.userId],
      foreignColumns: [user.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
  ],
);

export const account = pgTable(
  "account",
  {
    id: text("id").notNull(),
    accountId: text("accountId").notNull(),
    providerId: text("providerId").notNull(),
    userId: text("userId").notNull(),
    accessToken: text("accessToken"),
    refreshToken: text("refreshToken"),
    idToken: text("idToken"),
    accessTokenExpiresAt: timestamp("accessTokenExpiresAt", timestampConfig),
    refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt", timestampConfig),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("createdAt", timestampConfig)
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updatedAt", timestampConfig)
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    primaryKey({ name: "account_pkey", columns: [table.id] }),
    index("account_userId_idx").on(table.userId),
    foreignKey({
      name: "account_userId_fkey",
      columns: [table.userId],
      foreignColumns: [user.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
  ],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").notNull(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expiresAt", timestampConfig).notNull(),
    createdAt: timestamp("createdAt", timestampConfig)
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp("updatedAt", timestampConfig)
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    primaryKey({ name: "verification_pkey", columns: [table.id] }),
    index("verification_identifier_idx").on(table.identifier),
  ],
);

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const authSchema = {
  user,
  session,
  account,
  verification,
  userRelations,
  sessionRelations,
  accountRelations,
};

export type User = typeof user.$inferSelect;
export type NewUser = typeof user.$inferInsert;
export type Session = typeof session.$inferSelect;
export type NewSession = typeof session.$inferInsert;
export type Account = typeof account.$inferSelect;
export type NewAccount = typeof account.$inferInsert;
export type Verification = typeof verification.$inferSelect;
export type NewVerification = typeof verification.$inferInsert;
