# Knit Admin Backend - TypeScript

## Setup Instructions

### Prerequisites

- Node.js 18+ installed
- npm or yarn package manager

### Installation

1. Install dependencies:

```bash
npm install
```

2. Set up environment variables - Create `.env` file in the backend root:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
JWT_SECRET=your_jwt_secret
PORT=3000
NODE_ENV=development
```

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
