# Knit Admin Backend - TypeScript

## Setup Instructions

### Prerequisites

- Node.js 20.19+ installed
- npm or yarn package manager

### Installation

1. Install dependencies:

```bash
npm install
```

2. Set up environment variables - Create `.env` file in the backend root:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
DESKTOP_SUPABASE_URL=your_desktop_supabase_url
DESKTOP_SUPABASE_SERVICE_ROLE_KEY=your_desktop_supabase_service_role_key
MOBILE_SUPABASE_URL=your_mobile_supabase_url
MOBILE_SUPABASE_SERVICE_ROLE_KEY=your_mobile_supabase_service_role_key
DIRECTORY_SUPABASE_URL=your_directory_supabase_url
DIRECTORY_SUPABASE_SERVICE_ROLE_KEY=your_directory_supabase_service_role_key
JWT_SECRET=your_jwt_secret
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
AI_PROVIDER=google-gemini-api
GEMINI_API_KEY=your_google_api_key
GEMINI_MODEL=gemini-2.5-flash
GEMINI_API_BASE_URL=https://generativelanguage.googleapis.com
```

The AI decision-support feature reads its provider credentials from backend
environment variables only. Do not expose the AI key in frontend code.

The desktop, mobile, and directory Supabase values are required when those
data domains are enabled. Match the exact variable names above, because the
runtime reads `DESKTOP_SUPABASE_*`, `MOBILE_SUPABASE_*`, and
`DIRECTORY_SUPABASE_*`.

The current Node backend integration is set up for the Google Gemini API using
the `generateContent` REST endpoint with API-key authentication. If you prefer
another provider later, the backend still supports an OpenAI-compatible
fallback through `AI_API_KEY`, `AI_MODEL`, and `AI_API_BASE_URL`.

### Development

Run the development server with TypeScript support:

```bash
npm run dev
```

This uses `tsx` to run TypeScript files directly without compilation.

### Production Build

1. Build the TypeScript code:

```bash
npm run build
```

This compiles TypeScript to JavaScript in the `dist/` directory.

2. Start the production server:

```bash
npm start
```

### Project Structure

```
backend/
├── src/
│   ├── controllers/
│   │   └── authController.ts       # Auth endpoints
│   ├── models/
│   │   └── userModel.ts            # Database operations
│   ├── routes/
│   │   └── authRoutes.ts           # Route definitions
│   ├── types/
│   │   └── user.ts                 # TypeScript interfaces
│   ├── utils/
│   │   └── db.ts                   # Supabase client
│   ├── app.ts                      # Express app setup
│   └── server.ts                   # Server entry point
├── tsconfig.json                   # TypeScript configuration
├── package.json                    # Dependencies & scripts
└── .env                           # Environment variables
```

### API Endpoints

#### GET /api/ai/health

Admin-only health check for the AI provider. This endpoint verifies whether the
configured provider is reachable right now and whether the backend would fall
back to built-in heuristics.

#### POST /api/ai/portfolio-forecast

Generate forecasted operational insights and recommended actions from current
dashboard behavior. This endpoint requires authentication.

If `AI_API_KEY` and `AI_MODEL` are configured, the backend will try to use the
configured provider. By default this project now expects the Google Gemini API
through `GEMINI_API_KEY` and `GEMINI_MODEL`. If the provider is missing or
unavailable, it falls back to built-in forecasting heuristics so the UI still
works.

#### POST /api/auth/login

Login with email and password

**Request:**

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**

```json
{
  "token": "jwt_token",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "user_role": "user",
    "role": "user"
  },
  "message": "Login successful"
}
```

#### POST /api/auth/register

Register a new user

**Request:**

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**

```json
{
  "token": "jwt_token",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "user_role": "user",
    "role": "user"
  },
  "message": "Registration successful"
}
```

### TypeScript Features

- ✅ Strict type checking
- ✅ Interfaces for all data models
- ✅ Type-safe Express handlers
- ✅ Full IntelliSense support
- ✅ Better error catching at compile time

### Scripts

| Script          | Description                          |
| --------------- | ------------------------------------ |
| `npm run dev`   | Run development server with tsx      |
| `npm run build` | Compile TypeScript to JavaScript     |
| `npm start`     | Run production server                |
| `npm run watch` | Watch files and recompile on changes |

### Dependencies

- **express** - Web framework
- **@supabase/supabase-js** - Database client
- **jsonwebtoken** - JWT handling
- **cors** - CORS middleware
- **typescript** - TypeScript compiler
- **tsx** - TypeScript executor for development
