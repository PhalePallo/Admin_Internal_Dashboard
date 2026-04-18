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

test("support ticket listing requires authentication", async () => {
  const response = await request("/api/support");
  const payload = await readJson(response);

  assert.equal(response.status, 401);
  assert.equal(payload.error, "No token provided");
});

test("support ticket status updates reject sales users", async () => {
  const response = await request(
    "/api/support/00000000-0000-0000-0000-000000000000/status",
    {
      method: "PUT",
      headers: {
        ...jsonHeaders,
        Authorization: `Bearer ${createToken("sales")}`,
      },
      body: JSON.stringify({ status: "Resolved" }),
    }
  );

  const payload = await readJson(response);

  assert.equal(response.status, 403);
  assert.equal(payload.error, "Access denied. Required roles: admin, ops");
});

test("support ticket status updates validate the new status before touching Supabase", async () => {
  const response = await request(
    "/api/support/00000000-0000-0000-0000-000000000000/status",
    {
      method: "PUT",
      headers: {
        ...jsonHeaders,
        Authorization: `Bearer ${createToken("ops")}`,
      },
      body: JSON.stringify({ status: "Done" }),
    }
  );

  const payload = await readJson(response);

  assert.equal(response.status, 400);
  assert.equal(
    payload.error,
    "Invalid status. Must be: Open, Pending, Resolved, or Closed"
  );
  assert.equal(typeof payload.requestId, "string");
  assert.ok(response.headers.get("x-request-id"));
});
