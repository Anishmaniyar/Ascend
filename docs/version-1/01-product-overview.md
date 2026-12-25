# Version 1 — Product Overview

## Problem

Students preparing for placement aptitude tests and competitive exams often practise across scattered PDFs, question banks, and ad hoc quizzes. They lack:

- A clear curriculum path from topic to subtopic to question.
- A single place to switch between untimed practice and timed test conditions.
- Immediate, trustworthy feedback on correctness with explanations.
- Visibility into progress over time, strengths, weaknesses, streaks, and standing.
- Company-specific practice aligned to real hiring patterns.
- An administrative workflow to maintain quality-controlled question content.

Ascend addresses these needs with a structured, progress-oriented preparation platform.

## Users and personas

| Persona | Needs | Primary surfaces |
|---|---|---|
| Learner (student/candidate) | Practise by topic, simulate timed tests, review mistakes, track progress, prepare for specific companies | Marketing pages, dashboard, topics, practice/test sessions, results, progress, sheets, leaderboards, discussions, profile |
| Administrator | Maintain curriculum and question quality, publish badge definitions, manage company sheets, schedule and run contests | `/admin` area and protected admin APIs |
| Platform operator | Run the API, worker, database, cache, and monitoring stack reliably | Docker Compose, environment configuration, health/metrics endpoints, logs, CI |

## Value proposition

- **Structured path:** every question belongs to a subtopic inside a topic; sessions are launched from a subtopic.
- **Practice plus assessment:** practice mode gives feedback as the learner works; test mode enforces a server-controlled timer and produces a result snapshot.
- **Trustworthy results:** correctness, scoring, time limits, and completion are derived server-side rather than trusted from the client.
- **Progress that compounds:** attempts feed history, XP, streaks, badges, and leaderboards.
- **Quality-controlled content:** authored questions are drafts until explicitly approved for import.

## Core learner journey

```mermaid
flowchart TD
    A[Register or sign in] --> B[Browse topics]
    B --> C[Open a subtopic]
    C --> D{Choose mode}
    D -->|Practice| E[Start or resume practice session]
    D -->|Test| F[Start timed test session]
    E --> G[Submit answers one at a time]
    G --> H[Receive immediate correctness and feedback]
    H --> E
    F --> I[Answer, mark for review, track unanswered]
    I --> J[Submit test or hit server deadline]
    E --> K[Complete session]
    J --> K
    K --> L[Review score, accuracy, time, solutions]
    L --> M[Progress, history, XP, badges, leaderboard update]
    M --> N[Continue with topics, company sheets, or contests]
```

### Supporting journeys

- **Company preparation:** a learner opens the Sheets area, chooses a company sheet, and practises its linked approved questions; solved progress is calculated from attempts.
- **Contest participation:** an authenticated learner lists contests, registers, attempts live-contest questions, and views stored rankings/results. Deadline and registration rules are enforced server-side.
- **Community:** learners browse discussions, open details, post comments/replies, and like discussions; ownership and privacy rules are checked in services.
- **Administration:** an administrator creates topics/subtopics, adds questions with exactly one correct option, manages badges and company sheets, and creates/manages contests.

## Feature scope (baseline)

| Domain | Baseline capabilities |
|---|---|
| Identity and access | Email/password registration and login, `/me`, refresh rotation, logout/session revocation, permission checks |
| Curriculum | Topic and subtopic lists, question counts, subtopic question listing with pagination and filtering |
| Question bank | MCQ/numeric question model, options with one correct answer, solutions/explanations, admin create/update/delete |
| Practice | Start/resume session for a subtopic, fetch questions without answer leakage, submit answer, complete session with results |
| Tests | Timed session lifecycle, server start time, answer saving, review flag, auto-submit after expiry, test history |
| Progress | Profile stats, practice history, XP, streaks, badges, leaderboard |
| Company sheets | Sheet model linked to questions, listing/progress, admin create/update/delete |
| Contests | Contest schedule/status, registration, live attempt and answer submission, completion and rankings, analytics/admin endpoints |
| Community | Discussions, comments, replies, likes |
| Operations | Health endpoints, structured logs, rate limiting, Redis cache, queues/outbox, metrics |

## Explicit non-goals for v1

- Third-party or social sign-in (Google OAuth was not implemented).
- Password reset and email delivery flows.
- Native mobile applications.
- Public shareable profile pages.
- Payment or subscription features.

## Domain vocabulary

| Term | Meaning |
|---|---|
| Topic | Top-level curriculum category containing subtopics |
| Subtopic | Leaf curriculum unit that owns questions and is the target for practice sessions |
| Question | A prompt with options (MCQ) or a numeric answer, difficulty, solution/explanation, and type |
| Option | A selectable answer choice for an MCQ; exactly one option is correct |
| Practice session | Session tied to a subtopic; may provide immediate feedback; completed with a result snapshot |
| Test session | Timed session with server-controlled start/expiry, review marks, and completion results |
| Attempt | A learner's submitted answer for a question in a session; uniqueness prevents duplicates |
| Sheet | Company-oriented collection of questions, linked through `SheetQuestion` |
| Contest | Scheduled assessment with registration, live attempt window, stored results and rankings |
| XP / badge / streak | Progression signals derived from attempt and completion behavior |

## Success criteria

- Learners can complete the full register → study → practise/test → review → progress loop.
- Administrators can manage curriculum, questions, badges, sheets, and contests without direct database edits.
- The API enforces authentication, authorization, validation, session ownership, timing, and scoring invariants.
- The platform stays operable with health checks, logs, migrations, and seedable reference data.
