import { Request } from "express";

const trimConfiguredUrl = (value?: string) =>
  value?.trim().replace(/\/$/, "") || undefined;

const isLocalUrl = (value?: string) => {
  if (!value) {
    return false;
  }

  if (value.startsWith("tauri://") || value.includes("tauri.localhost")) {
    return true;
  }

  try {
    const parsed = new URL(value);
    return (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "0.0.0.0"
    );
  } catch {
    return false;
  }
};

export const getRequestOrigin = (req: Request): string | undefined => {
  const originHeader = req.get("origin");
  if (originHeader) return originHeader;

  const refererHeader = req.get("referer");
  if (refererHeader) {
    try {
      return new URL(refererHeader).origin;
    } catch {
      // Ignore malformed referer values and fall through to host-based inference.
    }
  }

  const forwardedHost = req.get("x-forwarded-host");
  const requestHost = forwardedHost || req.get("host");
  if (!requestHost) return undefined;

  const forwardedProto = req.get("x-forwarded-proto");
  const requestProtocol = forwardedProto || req.protocol;

  return `${requestProtocol}://${requestHost}`;
};

const validateConfiguredRedirectUrl = (
  value: string,
  envKey: "RESET_PASSWORD_REDIRECT_URL" | "INVITE_REDIRECT_URL"
) => {
  try {
    new URL(value);
  } catch {
    throw new Error(
      `${envKey} must be set to a valid absolute URL. No redirect fallback is enabled.`
    );
  }

  if (process.env.NODE_ENV === "production" && isLocalUrl(value)) {
    throw new Error(
      `${envKey} cannot point to localhost in production. Set the real deployed frontend URL explicitly.`
    );
  }
};

export const getRedirectUrl = (
  req: Request,
  path: "/reset-password" | "/accept-invite",
  overrideEnvKey?: "RESET_PASSWORD_REDIRECT_URL" | "INVITE_REDIRECT_URL"
) => {
  void req;

  if (!overrideEnvKey) {
    throw new Error(
      `A redirect configuration key is required for ${path}. No redirect fallback is enabled.`
    );
  }

  const configuredOverride = trimConfiguredUrl(process.env[overrideEnvKey]);

  if (!configuredOverride) {
    throw new Error(
      `${overrideEnvKey} must be configured explicitly for ${path}. No redirect fallback is enabled.`
    );
  }

  validateConfiguredRedirectUrl(configuredOverride, overrideEnvKey);

  return configuredOverride;
};
