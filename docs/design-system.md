# SignalDesk design system

## Audience and goals

Product leads and delivery managers need a quick view of business performance, project health and the next action to take. The overview prioritizes high level metrics, a trend chart and project risk. The directory and reports support deeper investigation.

## Foundations

| Token | Value | Use |
| --- | --- | --- |
| Forest | `#12372e` | Primary buttons and strong surfaces |
| Sidebar | `#102f27` | Persistent navigation |
| Signal | `#117b5b` | Links, charts and focus accents |
| Mint | `#d8f5e6` | Positive indicators |
| Canvas | `#f3f6f2` | Application background |
| Paper | `#ffffff` | Cards and dialogs |
| Ink | `#182c26` | Primary text |
| Muted | `#5d7066` | Secondary text |
| Line | `#dfe7e0` | Boundaries and dividers |

The type stack uses Inter when available, then system sans serif. Headings use tight tracking and a strong weight. Body text uses 15–16 px, labels 14 px and secondary metadata 12 px. Spacing follows a 4 px base with 8, 12, 16, 20, 24 and 36 px intervals. Cards use 16 px corners and controls use 10 px corners.

## Components

- Primary button uses a forest surface and white text. Secondary buttons have a white surface and border.
- Status badges combine a colored dot with a text label. On track uses green, at risk uses amber, and completed uses blue.
- Form controls have visible labels, validation messages and visible keyboard focus.
- Modal dialogs use native dialog focus management. Navigation exposes the current page.
- Charts include labeled axes and an accessible summary. Data can also be exported as CSV.

## Screens

### Overview

Navigation sits on the left, with workspace search and account controls in the header. The main area contains date selection, four KPI cards, the trend chart, the AI brief and the project table.

![Desktop overview](screenshots/overview-desktop.png)

### Projects

Search and status filters narrow the directory. Column headings change sort order. Page controls move through results. A project action opens the edit form or a deletion confirmation.

![Project directory](screenshots/projects.png)

### Reports

The selected date range controls KPI totals and chart data. Export downloads the underlying daily records as CSV.

![Reports](screenshots/reports.png)

### AI assistant

Suggested questions and a text field start a grounded conversation. The semantic search panel loads a local model after activation and displays ranked project matches.

![Assistant](screenshots/assistant.png)

### Settings and sign in

Settings shows the current workspace and access level. Administrator sign in uses an email and password. Guest sessions have isolated data.

### Mobile overview

At narrow widths the navigation becomes a drawer, metric cards use two columns, and charts and tables stack vertically.

![Mobile overview](screenshots/overview-mobile.png)
