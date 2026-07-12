import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import {
  type OAuth2Tokens,
  validateAuthorizationCode,
} from "better-auth/oauth2";
import { genericOAuth } from "better-auth/plugins";
import { db } from "../../db";
import { authSchema } from "../../db/schema";
import {
  DAUTH_AUTHORIZATION_URL,
  DAUTH_SCOPES,
  DAUTH_TOKEN_URL,
  DAUTH_USER_INFO_URL,
} from "./dauth-debug";
import { normalizeDauthProfile } from "./dauth-profile";
import { USER_ROLE_VALUES, UserRole } from "./user-roles";

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is not set`);
  }

  return value;
}

function getDauthTokenExpiry(value: unknown) {
  const numericValue =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value)
        : Number.NaN;

  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return undefined;
  }

  const expiresAtMilliseconds =
    numericValue >= 1_000_000_000_000
      ? numericValue
      : numericValue >= 1_000_000_000
        ? numericValue * 1_000
        : Date.now() + numericValue * 1_000;
  const expiresAt = new Date(expiresAtMilliseconds);

  return Number.isNaN(expiresAt.getTime()) ? undefined : expiresAt;
}

async function exchangeDauthAuthorizationCode({
  code,
  redirectURI,
  codeVerifier,
}: {
  code: string;
  redirectURI: string;
  codeVerifier?: string;
}): Promise<OAuth2Tokens> {
  const tokens = await validateAuthorizationCode({
    code,
    codeVerifier,
    redirectURI,
    tokenEndpoint: DAUTH_TOKEN_URL,
    authentication: "post",
    options: {
      clientId: getRequiredEnv("DAUTH_CLIENT_ID"),
      clientSecret: getRequiredEnv("DAUTH_SECRET"),
    },
  });
  const accessTokenExpiresAt = getDauthTokenExpiry(tokens.raw?.expires_in);
  const refreshTokenExpiresAt = getDauthTokenExpiry(
    tokens.raw?.refresh_token_expires_in,
  );

  if (accessTokenExpiresAt) {
    tokens.accessTokenExpiresAt = accessTokenExpiresAt;
  }

  if (refreshTokenExpiresAt) {
    tokens.refreshTokenExpiresAt = refreshTokenExpiresAt;
  }

  return tokens;
}

async function readDauthUserInfo(accessToken: string) {
  const response = await fetch(DAUTH_USER_INFO_URL, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(`DAuth userinfo request failed with ${response.status}`);
  }

  const profile = (await response.json()) as Record<string, unknown>;
  const nestedProfile = profile.user ?? profile.data;

  const rawProfile =
    nestedProfile &&
    typeof nestedProfile === "object" &&
    !Array.isArray(nestedProfile)
      ? (nestedProfile as Record<string, unknown>)
      : profile;
  const dauthProfile = normalizeDauthProfile(rawProfile);

  return {
    batch: dauthProfile.batch,
    dauthId: dauthProfile.dauthId,
    email: dauthProfile.email,
    emailVerified: true,
    id: dauthProfile.dauthId,
    name: dauthProfile.name,
  };
}
export const auth = betterAuth({
  basePath: "/api/auth",
  user: {
    additionalFields: {
      role: {
        type: [...USER_ROLE_VALUES],
        required: false,
        input: false,
        defaultValue: UserRole.USER,
      },
      dauthId: {
        type: "string",
        required: false,
        input: false,
      },
      batch: {
        type: "string",
        required: false,
        input: false,
      },
      passwordSetAt: {
        type: "date",
        required: false,
        input: false,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 8,
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: authSchema,
  }),
  plugins: [
    genericOAuth({
      config: [
        {
          providerId: "dauth",
          clientId: getRequiredEnv("DAUTH_CLIENT_ID"),
          clientSecret: getRequiredEnv("DAUTH_SECRET"),
          authorizationUrl: DAUTH_AUTHORIZATION_URL,
          disableImplicitSignUp: true,
          getToken: exchangeDauthAuthorizationCode,
          tokenUrl: DAUTH_TOKEN_URL,
          scopes: DAUTH_SCOPES,
          async getUserInfo(tokens) {
            if (!tokens.accessToken) {
              return null;
            }

            return readDauthUserInfo(tokens.accessToken);
          },
          mapProfileToUser(profile: Record<string, unknown>) {
            const dauthProfile = normalizeDauthProfile(profile);

            return {
              batch: dauthProfile.batch,
              dauthId: dauthProfile.dauthId,
              email: dauthProfile.email,
              emailVerified: true,
              name: dauthProfile.name,
            };
          },
        },
      ],
    }),
    nextCookies(),
  ],
});
