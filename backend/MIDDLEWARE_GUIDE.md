# Backend Middleware Guide

## Overview

Complete middleware suite for secure, validated, and logged API requests.

---

## Middleware Stack (Applied in app.ts)

### 1. **Security Headers** (First)

- CORS configuration
- X-Frame-Options (prevent clickjacking)
- Content-Security-Policy
- X-Content-Type-Options (prevent MIME sniffing)

### 2. **Request Parsing**

- JSON body parsing (10MB limit)
- URL-encoded parsing

### 3. **Request Logging**

- Logs all incoming requests with IP, method, URL
- Logs response times

### 4. **Input Sanitization**

- Removes HTML tags and dangerous characters
- Prevents XSS attacks

### 5. **Rate Limiting**

- General API: 100 requests/minute
- Auth endpoints: 5 requests/15 minutes (stricter)
- Returns 429 if exceeded

### 6. **Route Handlers** (protected with specific middleware)

### 7. **Error Handling** (Last)

- Catches all errors from routes
- Returns consistent error format
- Doesn't expose stack traces in production

---

## Using Middlewares in Routes

### Authentication Required (Any logged-in user)

```ts
import { verifyToken, asyncHandler } from "../middlewares/index.js";

router.get(
  "/profile",
  verifyToken,
  asyncHandler(async (req, res) => {
    const user = req.user; // { id, email, role }
    res.json({ user });
  })
);
```

### Admin Only

```ts
import {
  verifyToken,
  requireAdmin,
  asyncHandler,
} from "../middlewares/index.js";

router.post(
  "/users",
  verifyToken,
  requireAdmin,
  asyncHandler(async (req, res) => {
    res.json({ message: "Admin action" });
  })
);
```

### Multiple Roles

```ts
import { verifyToken, authorize, asyncHandler } from "../middlewares/index.js";

router.post(
  "/payments",
  verifyToken,
  authorize("admin", "sales"),
  asyncHandler(async (req, res) => {
    res.json({ message: "Payment created" });
  })
);
```

### Input Validation

```ts
import {
  validateRequest,
  commonValidations,
  asyncHandler,
} from "../middlewares/index.js";

router.post(
  "/register",
  validateRequest([commonValidations.email, commonValidations.password]),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    res.json({ success: true });
  })
);
```

### Custom Validation

```ts
import { validateRequest, asyncHandler } from "../middlewares/index.js";

router.post(
  "/create-school",
  validateRequest([
    {
      field: "name",
      validate: (value) => typeof value === "string" && value.length > 0,
      message: "School name is required",
    },
    {
      field: "email",
      validate: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      message: "Valid email is required",
    },
  ]),
  asyncHandler(async (req, res) => {
    const { name, email } = req.body;
    res.status(201).json({ school: { name, email } });
  })
);
```

---

## Error Handling

All errors are caught and handled consistently:

```ts
throw new Error("Something went wrong");
// Returns: 500 { error: "Something went wrong" }

const error = new Error("Not found");
error.status = 404;
throw error;
// Returns: 404 { error: "Not found" }
```

---

## Available Middlewares

### `verifyToken`

Verifies JWT and attaches user info to request.

- User object available at `req.user`
- Properties: `id`, `email`, `role`

### `requireAdmin`

Requires user role to be "admin".

- Returns 403 if not admin

### `authorize(...roles)`

Requires user to have one of specified roles.

```ts
authorize("admin", "sales");
```

### `validateRequest(rules)`

Validates request body against rules.

- Rules array with: `field`, `validate`, `message`

### `asyncHandler(handler)`

Wraps async route handlers to catch errors.

- Automatically calls `next(error)`

### `securityHeaders`

Sets security headers on response.

- Applied automatically in app.ts

### `requestLogger`

Logs all incoming requests and response times.

- Applied automatically in app.ts

### `apiRateLimiter`

Rate limits API requests (100/minute).

- Applied automatically in app.ts

### `authRateLimiter`

Rate limits auth endpoints (5/15 minutes).

- Applied to /api/auth routes

### `sanitizeRequestBody`

Removes HTML and dangerous characters from request body.

- Applied automatically in app.ts

---

## Common Validation Rules

```ts
import { commonValidations } from "../middlewares/index.js";

commonValidations.email; // Valid email format
commonValidations.password; // Strong password: 8+ chars with uppercase, lowercase, and number
commonValidations.role; // Allowed values: admin, sales, ops
```

---

## Password Strength Requirements

Minimum 8 characters with:

- ✓ At least one uppercase letter (A-Z)
- ✓ At least one lowercase letter (a-z)
- ✓ At least one number (0-9)

Example strong passwords:

- `Admin123` ✓
- `MyPassword456` ✓
- `password` ✗ (no uppercase/number)
- `Pass12` ✗ (too short)

---

## Request/Response Examples

### Login with Validation

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@knit.com",
  "password": "Admin123"
}

Response (200):
{
  "token": "eyJhbGc...",
  "user": {
    "id": "user123",
    "email": "admin@knit.com",
    "role": "admin"
  },
  "message": "Login successful"
}

Response (400 - Invalid email):
{
  "error": "Validation failed",
  "details": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

### Admin-Only Endpoint

```http
GET /api/users
Authorization: Bearer eyJhbGc...

Response (200):
{
  "message": "Users list",
  "requestedBy": "admin123"
}

Response (401 - No token):
{
  "error": "No token provided"
}

Response (403 - Not admin):
{
  "error": "Admin access required"
}
```

### Rate Limited Response

```json
Response (429 - Too many requests):
{
  "error": "Too many requests, please try again later",
  "retryAfter": 45
}
```

---

## Environment Variables Required

```env
JWT_SECRET=your_jwt_secret_key
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

---

## Best Practices

1. **Always use `verifyToken`** on protected routes.
2. **Always use `asyncHandler`** on async route handlers.
3. **Validate input** with `validateRequest` or custom validation.
4. **Use `requireAdmin`** for admin-only routes.
5. **Use `authorize(...roles)`** for role-based access.
6. **Throw errors** with custom status codes when needed.
7. **Do not manually format generic errors** when the global error handler can do it consistently.

---

## Testing Routes

### Using cURL

```bash
# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@knit.com","password":"Admin123"}'

# Protected endpoint with token
curl -X GET http://localhost:3000/api/users/profile \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Using Postman

1. Login and copy token from response
2. Set header: `Authorization: Bearer {token}`
3. Make request to protected endpoint
