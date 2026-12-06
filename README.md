# Work Orders: a Playwright test automation demo

A small app for tracking repair jobs on physical assets (a pump, a pipe), with Playwright tests at three levels and a GitHub Actions pipeline. The app is deliberately tiny. The tests are what this repo is about.

## The app

- **Backend:** Node.js, TypeScript and Express, with in-memory storage. `POST /login` returns a token; `GET/POST/PUT/DELETE /work-orders` need it.
- **Frontend:** React and TypeScript (Vite): a sign-in page, a list of work orders and an add/edit form.
- **Rules:** two users. `admin` can delete; `user` can create and edit but gets **403** on delete. No token or a bad token gives **401**. A missing title, a title over 100 characters or an unknown priority gives **400** with a clear message.
- **Test mode:** `POST /test/reset` exists only when the server runs with `TEST_MODE=true`.

### Run it locally

```bash
npm install
npx playwright install chromium firefox
npm run dev            # app on http://localhost:5173 (API on :3001)
```

Sign in as `admin` / `admin123` or `user` / `user123`.

| Command | Runs |
| --- | --- |
| `npm test` | API tests and UI tests in Chromium (Playwright starts the app itself) |
| `npm run test:api` / `npm run test:ui` | One level only |
| `npm run test:firefox` | UI tests in Firefox |
| `npm run report` | Opens the last HTML report |

## Test strategy

Each level tests what it is best at, so the slow tests stay few:

| Level | Folder | What it covers | Why here |
| --- | --- | --- | --- |
| **API** (25 tests) | `tests/api` | Create, read, update, delete; 401 vs 403 on every endpoint; each validation rule, including the 100-character boundary | Business rules and security are fastest and most precise to check directly, with no browser. Tests compare the **whole response body** and read data back, not just the status code. |
| **UI** (8 tests) | `tests/ui` | Sign in and out, create, edit, the validation message, delete buttons by role | What the user actually sees and does. Only the main journeys, since the rules are already covered by the API tests. |
| **UI, mocked** (4 tests) | `tests/ui/mocked` | Slow API (loading message, Save disabled), server error (friendly message, "Try again", form input kept) | Failure paths are hard to trigger on a real server. `page.route()` makes them happen on demand. |

How the tests are built:

- **Independent and parallel.** Each test creates its own data through the API (unique titles) and a fixture deletes it afterwards, even if the test fails. No test relies on another one or on a reset, so they would also work against a shared staging environment.
- **Fixtures** (`tests/fixtures.ts`) give tests ready-made API clients per role, a fresh work order and the Page Objects.
- **Page Object Model** (`tests/ui/pages`): the Page Objects hold the locators and actions, and the checks stay in the tests. Locators use roles and labels (`getByRole`, `getByLabel`), as a user or screen reader would.
- **Saved login** (`storageState`): logging in happens once per role in a setup step, so UI tests don't go through the sign-in screen each time.
- **No fixed waits.** Playwright's auto-waiting assertions only. The "slow API" tests hold the request until the test releases it, instead of guessing a delay.

### What I deliberately didn't automate

- **Visual checks** (pixel comparison): brittle for a UI this early.
- **Performance and load:** this needs a different tool, such as k6, and a real environment.
- **A full accessibility audit:** the app uses proper roles and labels, but an axe scan and keyboard checks would be the next step.
- **Firefox in CI:** it runs locally, and CI is kept fast with Chromium only. Adding it is one line.
- **Component unit tests:** too little UI logic to be worth it here.
- **Exploratory and usability testing:** still a person's job.

## CI (GitHub Actions)

`.github/workflows/tests.yml` runs on every push and pull request:

```text
API tests ──► UI tests, shard 1/2 ─┐
          └─► UI tests, shard 2/2 ─┴─► Merge HTML report
```

UI tests only run if the API tests pass. They are split across two machines (sharding), and each machine runs tests in parallel (workers). A failed test is retried once with a **trace** recorded.

**Finding the report:** open the run under the **Actions** tab, download the `playwright-report` artifact, unzip it and run `npx playwright show-report <folder>`. Click a failed test to open its trace, which shows every step with the page, network calls and console output.

## Built with AI assistance

I built this with Claude Code, in small steps, reviewing each one before moving on. To make sure the tests are meaningful and don't just pass, I checked them like this:

- **I broke the app on purpose eight times.** Each time, the expected test failed and nothing else did:

  | Bug I introduced | Caught by |
  | --- | --- |
  | A normal user can delete | `access-control.spec.ts` (403 test) |
  | Title limit lets 101 characters through | `validation.spec.ts` (boundary test) |
  | `createdBy` always says "admin" | `work-orders.spec.ts` (create test) |
  | Updating silently ignores the status | `work-orders.spec.ts` (update test) |
  | Save button can be clicked twice while saving | `mocked/server-problems.spec.ts` |
  | Server error details shown to the user | `mocked/server-problems.spec.ts` (two tests) |
  | Edit form opens without the current values | `ui/work-orders.spec.ts` (edit test) |
  | Delete button shown to normal users | `ui/work-orders.spec.ts` (role test) |

  Two of these bugs (`createdBy` and status) still return 200/201, so a test that only checked status codes would have missed them.
- **Flakiness:** every API and Chromium test was run 5 times in parallel (`--repeat-each=5`): 188 out of 188 passed.
- **Clean-up:** after a full run, including a run with a failing test, only the starting data was left on the server.
- **CI failure path:** a failing test produces a retry, a trace and one merged report.

## Project layout

```text
server/src/            Express API (routes, rules, in-memory store)
web/src/               React app
tests/api/             API tests
tests/ui/              UI tests, Page Objects in tests/ui/pages, mocked tests in tests/ui/mocked
tests/setup/           Runs first: saves the logins
tests/fixtures.ts      Shared fixtures (API clients, test data, clean-up, Page Objects)
playwright.config.ts   Browsers, retries, traces, reports, starts the app
```
