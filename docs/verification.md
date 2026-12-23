# Verification report

## Checks

| Check | Result |
| --- | --- |
| TypeScript | Passed |
| Next.js production build and Worker packaging | Passed |
| Vitest unit, API and component tests | 9 passed |
| Playwright browser tests | 6 passed with the local model test enabled |
| Responsive layout | Desktop and mobile navigation verified |
| Authentication | Administrator sign-in and sign-out verified |
| Project management | Create, filter, edit and delete verified |
| Reporting | Date selection, chart changes and CSV download verified |
| AI | Grounded workspace responses and real local MiniLM semantic ranking verified |

The OpenAI streaming adapter was tested against a mocked provider response. A live provider request requires an OPENAI_API_KEY. The local semantic model was tested with its actual model files.

## Hosted verification

The public deployment was checked in a browser and through its API. Guest session creation, dashboard data, assistant responses, administrator sign-in and local semantic search all succeeded. The initial administrator check failed with the original PBKDF2 iteration count. The configuration was adjusted for the hosted runtime and the sign-in check then passed.

GitHub Actions quality checks passed. The optional Cloudflare deployment workflow was skipped because the public deployment uses Sites.

## Screenshots

- [Desktop overview](screenshots/overview-desktop.png)
- [Mobile overview](screenshots/overview-mobile.png)
- [Projects](screenshots/projects.png)
- [Reports](screenshots/reports.png)
- [Assistant](screenshots/assistant.png)

## Reproduce

Run pnpm typecheck, pnpm test, pnpm build, and pnpm test:e2e. Set RUN_MODEL_TEST=1 to include the model download and inference test. Set CAPTURE_SCREENSHOTS=1 to refresh screenshots. The model test requires network access.
