import test from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import jwt from "jsonwebtoken";
import app from "../src/app.ts";

let server: Server;
let baseUrl: string;
type JsonPayload = Record<string, any>;

const jsonHeaders = {
  "Content-Type": "application/json",
};

const createToken = (role: "admin" | "sales" | "ops" = "sales") =>
  jwt.sign(
    {
      id: `${role}@example.com`,
      email: `${role}@example.com`,
      role,
    },
    process.env.JWT_SECRET || "your-secret-key",
    { expiresIn: "1h" }
  );

const request = (path: string, init?: RequestInit) =>
  fetch(`${baseUrl}${path}`, init);

const readJson = async (response: Response): Promise<JsonPayload> =>
  (await response.json()) as JsonPayload;

test.before(async () => {
  server = await new Promise<Server>((resolve, reject) => {
    const instance = app.listen(0);
    instance.once("listening", () => resolve(instance));
    instance.once("error", reject);
  });

  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Unable to resolve the test server address.");
  }

  baseUrl = `http://127.0.0.1:${(address as AddressInfo).port}`;
});

test.after(async () => {
  if (!server) {
    return;
  }

  server.closeAllConnections?.();

  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
});

test("login remains public and validates the request body", async () => {
  const response = await request("/api/auth/login", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ email: "admin@knit.com" }),
  });

  const payload = await readJson(response);

  assert.equal(response.status, 400);
  assert.equal(payload.error, "Validation failed");
  assert.equal(typeof payload.requestId, "string");
  assert.ok(response.headers.get("x-request-id"));
});

test("registration rejects unauthenticated requests", async () => {
  const response = await request("/api/auth/register", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({
      email: "new.user@example.com",
      password: "ValidPass1!",
      role: "ops",
    }),
  });

  const payload = await readJson(response);

  assert.equal(response.status, 401);
  assert.equal(payload.error, "No token provided");
});

test("registration rejects authenticated non-admin users", async () => {
  const response = await request("/api/auth/register", {
    method: "POST",
    headers: {
      ...jsonHeaders,
      Authorization: `Bearer ${createToken("sales")}`,
    },
    body: JSON.stringify({
      email: "new.user@example.com",
      password: "ValidPass1!",
      role: "ops",
    }),
  });

  const payload = await readJson(response);

  assert.equal(response.status, 403);
  assert.equal(payload.error, "Admin access required");
});

test("registration still validates payloads for admins before calling external auth", async () => {
  const response = await request("/api/auth/register", {
    method: "POST",
    headers: {
      ...jsonHeaders,
      Authorization: `Bearer ${createToken("admin")}`,
    },
    body: JSON.stringify({
      email: "not-an-email",
      password: "weak",
      role: "admin",
    }),
  });

  const payload = await readJson(response);

  assert.equal(response.status, 400);
  assert.equal(payload.error, "Validation failed");
  assert.ok(Array.isArray(payload.details));
});

test("invite rejects unauthenticated requests", async () => {
  const response = await request("/api/auth/invite", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({
      email: "invite.user@example.com",
      role: "ops",
    }),
  });

  const payload = await readJson(response);

  assert.equal(response.status, 401);
  assert.equal(payload.error, "No token provided");
});

test("invite rejects authenticated non-admin users", async () => {
  const response = await request("/api/auth/invite", {
    method: "POST",
    headers: {
      ...jsonHeaders,
      Authorization: `Bearer ${createToken("sales")}`,
    },
    body: JSON.stringify({
      email: "invite.user@example.com",
      role: "ops",
    }),
  });

  const payload = await readJson(response);

  assert.equal(response.status, 403);
  assert.equal(payload.error, "Admin access required");
});

test("invite validates payloads for admins before calling Supabase", async () => {
  const response = await request("/api/auth/invite", {
    method: "POST",
    headers: {
      ...jsonHeaders,
      Authorization: `Bearer ${createToken("admin")}`,
    },
    body: JSON.stringify({
      email: "invite.user@example.com",
    }),
  });

  const payload = await readJson(response);

  assert.equal(response.status, 400);
  assert.equal(payload.error, "Validation failed");
  assert.ok(Array.isArray(payload.details));
});

test("accept invite validates strong passwords before calling Supabase", async () => {
  const response = await request("/api/auth/accept-invite", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({
      accessToken: "token",
      refreshToken: "refresh",
      password: "weak",
    }),
  });

  const payload = await readJson(response);

  assert.equal(response.status, 400);
  assert.equal(payload.error, "Validation failed");
  assert.ok(Array.isArray(payload.details));
});

test("user listing requires admin role", async () => {
  const response = await request("/api/users", {
    headers: {
      Authorization: `Bearer ${createToken("sales")}`,
    },
  });

  const payload = await readJson(response);

  assert.equal(response.status, 403);
  assert.equal(payload.error, "Admin access required");
});

test("pending invitation listing requires admin role", async () => {
  const response = await request("/api/users/invitations", {
    headers: {
      Authorization: `Bearer ${createToken("sales")}`,
    },
  });

  const payload = await readJson(response);

  assert.equal(response.status, 403);
  assert.equal(payload.error, "Admin access required");
});

test("pending invitation cancellation requires authentication", async () => {
  const response = await request(
    "/api/users/invitations/00000000-0000-0000-0000-000000000000",
    {
      method: "DELETE",
    }
  );

  const payload = await readJson(response);

  assert.equal(response.status, 401);
  assert.equal(payload.error, "No token provided");
});

test("pending invitation resend requires authentication", async () => {
  const response = await request(
    "/api/users/invitations/00000000-0000-0000-0000-000000000000/resend",
    {
      method: "POST",
    }
  );

  const payload = await readJson(response);

  assert.equal(response.status, 401);
  assert.equal(payload.error, "No token provided");
});

test("pending invitation resend requires admin role", async () => {
  const response = await request(
    "/api/users/invitations/00000000-0000-0000-0000-000000000000/resend",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${createToken("sales")}`,
      },
    }
  );

  const payload = await readJson(response);

  assert.equal(response.status, 403);
  assert.equal(payload.error, "Admin access required");
});

test("mobile student routes require authentication", async () => {
  const response = await request("/api/students");
  const payload = await readJson(response);

  assert.equal(response.status, 401);
  assert.equal(payload.error, "No token provided");
});

test("student creation now requires authentication", async () => {
  const response = await request("/api/students", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({
      application_id: "app-1",
      surname: "O'Brien",
      first_name: "Sam",
      date_of_birth: "2015-01-01",
      gender: "male",
      home_language: "English",
      id_number: "1234567890123",
    }),
  });

  const payload = await readJson(response);

  assert.equal(response.status, 401);
  assert.equal(payload.error, "No token provided");
});
