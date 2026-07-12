"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCurrentUser } from "@/lib/auth-guards";
import { getSafeRedirectPath, TARGET_URI_PARAM } from "@/lib/auth-redirects";
import { setPasswordFormSchema } from "@/lib/auth-validation";
import { db } from "../../../../db";
import {
  account as accountTable,
  user as userTable,
} from "../../../../db/schema";
import type { SetPasswordState } from "./state";

type RequestHeaders = Awaited<ReturnType<typeof headers>>;

function getErrorMessage(error: unknown) {
  if (!error || typeof error !== "object") {
    return "Unable to set your password. Please try again.";
  }

  if ("message" in error && typeof error.message === "string") {
    return error.message;
  }

  return "Unable to set your password. Please try again.";
}

async function markPasswordAsSet(userId: string) {
  const updatedUsers = await db
    .update(userTable)
    .set({ passwordSetAt: new Date() })
    .where(eq(userTable.id, userId))
    .returning({ id: userTable.id });

  if (updatedUsers.length === 0) {
    throw new Error("Unable to mark the password as set: user was not found.");
  }
}

async function hasCredentialPassword(userId: string) {
  const [credentialAccount] = await db
    .select({ id: accountTable.id })
    .from(accountTable)
    .where(
      and(
        eq(accountTable.userId, userId),
        eq(accountTable.providerId, "credential"),
        isNotNull(accountTable.password),
      ),
    )
    .limit(1);

  return Boolean(credentialAccount);
}

async function createPasswordSession(
  email: string,
  password: string,
  requestHeaders: RequestHeaders,
  callbackURL: string,
) {
  await auth.api.signInEmail({
    body: {
      callbackURL,
      email,
      password,
      rememberMe: true,
    },
    headers: requestHeaders,
  });
}

export async function setPasswordAction(
  _prevState: SetPasswordState,
  formData: FormData,
): Promise<SetPasswordState> {
  const parsedFields = setPasswordFormSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    [TARGET_URI_PARAM]: formData.get(TARGET_URI_PARAM) ?? undefined,
  });

  if (!parsedFields.success) {
    return {
      error:
        parsedFields.error.issues[0]?.message ??
        "Unable to set your password. Please try again.",
    };
  }

  const { password } = parsedFields.data;
  const targetUri = getSafeRedirectPath(parsedFields.data[TARGET_URI_PARAM]);
  const requestHeaders = await headers();
  const user = await getCurrentUser();

  if (!user) {
    return { error: "Sign in again before setting a password." };
  }

  if (user.passwordSetAt) {
    redirect(targetUri);
  }

  if (await hasCredentialPassword(user.id)) {
    try {
      await createPasswordSession(
        user.email,
        password,
        requestHeaders,
        targetUri,
      );
    } catch {
      return {
        error: "Password is already set. Sign in with your current password.",
      };
    }

    await markPasswordAsSet(user.id);
    redirect(targetUri);
  }

  try {
    await auth.api.setPassword({
      body: { newPassword: password },
      headers: requestHeaders,
    });
  } catch (error) {
    if (await hasCredentialPassword(user.id)) {
      await markPasswordAsSet(user.id);
      redirect(targetUri);
    }

    return { error: getErrorMessage(error) };
  }

  await markPasswordAsSet(user.id);
  await createPasswordSession(user.email, password, requestHeaders, targetUri);
  redirect(targetUri);
}
