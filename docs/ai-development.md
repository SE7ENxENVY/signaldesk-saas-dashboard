# AI development record

## Workflow

Codex assisted with architecture, implementation and review during this project. The project objective supplied the requirements for React, TypeScript, Next.js, Tailwind, AI integration, testing and deployment.

## Example instructions

The following are concise examples of instructions used to guide the work.

1. “Build a responsive analytics workspace with reusable navigation, metric cards, charts and a searchable project directory.”
2. “Keep provider credentials on the server, validate requests and scope every project operation to the signed session owner.”
3. “Use a local semantic model for project matching and label deterministic responses clearly when the OpenAI provider is unavailable.”
4. “Exercise project creation, editing, deletion, date filters, exports, sign in and mobile navigation in browser tests.”

## Review and improvements

The generated implementation was reviewed through TypeScript checks, unit and component tests, production builds and browser tests. Browser testing identified a project action menu that was clipped by the table container. The menu was moved to a portal and positioned relative to the viewport. The mobile navigation was also hidden from keyboard and screen reader access when closed.

AI responses are grounded in the selected workspace. The OpenAI API key is read only on the server. Model errors are surfaced to the user. The browser model is loaded only after the user activates semantic search.

## Evaluation notes

The default hosted environment has no OpenAI credential configured. Its chat uses labeled workspace insights. Semantic search uses a real local embedding model and needs network access to download its files. Configure an OpenAI key in the host secret manager to enable provider generated streaming.
