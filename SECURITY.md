# Security Policy

## Supported Use

This repository is intended to stay private and to be used by trusted internal collaborators only.

## Reporting a Security Issue

Do not open a public issue with secrets, tokens, customer data, or exploit details.

Report security concerns privately to the repository owner and include:

- what you found
- which environment is affected
- how to reproduce it
- what sensitive data may be exposed

## Secret Handling

- Keep all real secrets in environment variables only.
- Never commit populated `.env` files.
- Never place API keys in frontend code, client bundles, or browser storage.
- Keep Gemini, Supabase service-role, JWT, and other admin credentials on the backend only.
- Rotate any key that was pasted into chat, terminal history, screenshots, or old local files.

## Recommended Repository Hygiene

- Use `backend/.env.example` and `frontend/.env.example` as the setup contract.
- Review `git diff --cached` before every push.
- Run a secret scan before publishing changes to a new remote.
- Limit repository access to trusted collaborators.

## Deployment Guidance

- Configure secrets through your hosting platform's environment-variable settings.
- Use least-privilege service credentials where possible.
- Separate development, staging, and production secrets.
