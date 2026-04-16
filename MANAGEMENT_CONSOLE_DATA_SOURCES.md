# Management Console Data Sources

This document classifies each management console screen by how its data is sourced.

## Source Labels

- `Live`: displayed directly from Supabase-backed records.
- `Live-derived`: calculated from live Supabase records without relying on mock data.
- `Inferred`: heuristic signals built from live records where the schema does not yet model the business concept directly.

## Screen Map

### Dashboard Overview

- `Total Schools`: `Live`
  Source: `directory.Schools` when `DIRECTORY_SUPABASE_*` is configured, otherwise `desktop.schools`
- `Schools Onboarded`: `Live-derived`
  Source: current school workspace status and timestamps
- `Schools in Pipeline`: `Live-derived`
  Source: current school workspace status and timestamps
- `Collections & Payment Activity`: `Live-derived`
  Source: `desktop.payments`
- `Recent Student Records`: `Live`
  Source: `directory.Students` when `DIRECTORY_SUPABASE_*` is configured, otherwise legacy fallback sources
- `Product Adoption Signals`: `Inferred`
  Source: `desktop.payments`, `desktop.payment_activities`, `desktop.support_tickets`, `desktop.support_ticket_events`
- `Customer Satisfaction Indicators`: `Live-derived`
  Source: `desktop.support_tickets`
- `Alerts & Daily/Weekly Summaries`: `Live-derived`
  Source: payments, support, and onboarding rules derived from live records
- `What Needs Your Attention Today`: `Live-derived`
  Source: payments, support, school status, and onboarding rules
- `Header Notifications`: `Live-derived`
  Source: recent `desktop.support_tickets`

### Schools

- `School Management Hub`: `Live-derived`
  Source: current school workspace records plus `desktop.billing_learners`, `desktop.payments`, `desktop.payment_activities`, `desktop.support_tickets`, `desktop.support_ticket_events`
- `Derived risk score` and `health zone`: `Inferred`
  Source: weighted rules built from live payment, support, and activity signals

### Task Management

- `Task Management`: `Live-derived`
  Source: `desktop.schools`, `desktop.payments`, `desktop.support_tickets`
- Queue items are generated from current status and age rules, not from a dedicated task table.

### Customer Service

- `Support Overview`: `Live`
  Source: `desktop.support_tickets`
- `Recent Support Activity`: `Live`
  Source: `desktop.support_tickets`

### Finance

- `Finance Hub`: `Live-derived`
  Source: `desktop.payments`, `desktop.payment_activities`, `desktop.billing_learners`, `desktop.schools`
- `Run-rate projection`: `Inferred`
  Source: current successful payment history, annualized into a simple projection

### Settings

- `User Management`: `Live`
  Source: main Supabase `users`

## Current Gaps

- The legacy `applicationStats` summary is no longer surfaced in the UI because its values do not map cleanly to true application workflow states.
- There is no dedicated onboarding state model with fields such as `onboarding_started` or `onboarding_completed`.
- There is no dedicated product telemetry table for module usage events.
- There is no direct NPS or customer rating source in the current schema.
- There is no first-class task table; operational tasks are derived from live queue signals.

## Safety Notes

- The current dashboard read path is read-only and uses Supabase `select` queries.
- No dashboard feature should write back to Supabase unless a dedicated workflow explicitly requires it.
