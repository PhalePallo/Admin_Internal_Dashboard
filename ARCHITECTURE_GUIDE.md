# Knit Internal App Architecture Guide

## Purpose

This document explains how the Knit Internal App is structured, how its infrastructure fits together, which clean-code principles guide the implementation, and what "good documentation" should look like for a project of this size.

The goal is not only to help new contributors understand the system, but also to give the team a shared reference for maintenance, deployment, and future growth.

---

## 1. System Overview

The project is a full-stack internal operations application with two main codebases:

- `frontend/`
  - React + TypeScript + Vite
  - TailwindCSS styling
  - Optional Tauri desktop wrapper
- `backend/`
  - Express + TypeScript API
  - Middleware-driven request pipeline
  - Supabase used for authentication and data access

At a high level, the runtime flow is:

```text
User
  -> Frontend (React / Tauri)
  -> Backend API (Express)
  -> Supabase Auth + Supabase Data
```

The internal dashboard is responsible for:

- user authentication
- role-aware access
- admin operations
- support, schools, students, payments, and application management

---

## 2. Infrastructure View

### Frontend Runtime

The frontend can run in two modes:

- Web mode
  - served by Vite during development
  - can be deployed behind a standard web server or static hosting layer
- Desktop mode
  - wrapped by Tauri
  - uses native commands for local session persistence

### Backend Runtime

The backend is an Express server with:

- CORS handling
- security headers
- request logging
- request sanitization
- route-specific rate limiting
- centralized error handling

This creates a predictable request lifecycle:

```text
Request
  -> security headers / CORS
  -> body parsing
  -> logging
  -> sanitization
  -> general rate limiting
  -> route-level middleware
  -> controller
  -> error handler
```

### Authentication Infrastructure

Authentication is built on Supabase Auth.

The flow is:

```text
Login form
  -> POST /api/auth/login
  -> Supabase signInWithPassword
  -> backend issues JWT for app authorization
  -> frontend stores session
  -> protected routes become available
```

Key details:

- Supabase verifies the email/password
- the backend returns the application token and user profile
- the frontend persists the session
- Tauri mode stores the session via the native layer instead of plain browser-only storage

### Data Layer

The backend talks to Supabase clients through utility modules. This keeps connection logic out of controllers and makes the data-access surface easier to reason about.

### Deployment Configuration

The most important environment variables for deployment are:

- `SUPABASE_URL`
- `SUPABASE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (optional, but important for elevated operations)
- `JWT_SECRET`
- `FRONTEND_URL`
- `VITE_API_URL` when frontend and backend are hosted on different origins

Without these, auth and cross-origin behavior can become inconsistent or insecure.

---

## 3. Why This Architecture

This architecture was chosen because it balances speed, maintainability, and security for an internal business app.

### Why React + TypeScript + Vite

- fast UI development
- component reuse
- strong typing at the UI layer
- quick local development loop

### Why Tauri

- lightweight desktop packaging
- native integration when needed
- better local-session handling than relying only on browser storage

### Why Express + Middleware

- clear request pipeline
- easy to extend with auth, validation, and rate limiting
- good fit for CRUD-heavy internal systems

### Why Supabase

- avoids building custom authentication from scratch
- gives auth + database tooling in one ecosystem
- reduces security surface compared with homegrown password handling

---

## 4. Clean Code Approach Used In This App

This project should follow a few practical clean-code rules.

### 4.1 Clear Separation of Concerns

Different responsibilities live in different places:

- pages/components handle presentation and interaction
- `utils/` handle shared client logic
- routes define HTTP boundaries
- controllers coordinate request/response flow
- models or data utilities handle database work
- middleware handles cross-cutting behavior

This separation makes the code easier to debug and safer to change.

### 4.2 Shared Logic Before Copy-Paste

Good examples already present in the codebase:

- shared API logic in the frontend
- shared auth/session handling
- shared password requirement helpers
- shared validation rules in the backend

This keeps behavior consistent across screens and reduces bugs caused by duplicated logic.

### 4.3 Validation At The Edge

Important user input should be validated:

- in the frontend for fast user feedback
- in the backend for enforcement and security

This is especially important for login, password reset, and user creation.

### 4.4 Small, Focused Modules

A module should do one job well:

- `Login.tsx` should not know backend token rules
- the API client should not own page layout
- middleware should not contain page logic

Smaller modules reduce mental load and help changes stay local.

### 4.5 Centralized Error Handling

User-facing messages should be understandable, while logs should preserve technical detail for debugging.

This app already benefits from:

- a central backend error handler
- a shared frontend API error wrapper
- explicit auth and validation errors

### 4.6 Security-As-Part-Of-Design

Security should not be bolted on later.

In this app, that means:

- masking passwords
- using an external auth provider
- protecting routes
- persisting sessions carefully
- rate limiting auth endpoints
- validating input on both client and server

### 4.7 Prefer Explicitness Over Cleverness

Internal tools live a long time and are maintained by multiple people. Code should be readable first.

Good examples:

- descriptive variable names
- straightforward request flow
- explicit success/error states
- limited hidden side effects

---

## 5. Advantages Of This Approach

### For the Team

- easier onboarding
- easier debugging
- clearer ownership boundaries
- less accidental coupling between frontend and backend

### For the Product

- faster feature delivery
- safer auth flow
- easier maintenance as admin features grow
- better consistency in validation and error handling

### For Operations

- health endpoint available
- middleware structure makes it easier to audit request behavior
- deployment variables are easy to enumerate

---

## 6. Tradeoffs And Current Weak Spots

No architecture is free of tradeoffs.

Current disadvantages or risks include:

- some deployment behavior still depends on correct environment configuration
- auth/session persistence is improved, but not yet full OS-keychain storage
- the current rate limiter is in-memory, so it is not ideal for horizontally scaled production
- the repo-level documentation is still sparse compared with the actual system complexity

These are manageable, but they should be documented clearly.
