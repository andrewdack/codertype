# Codertype

Practice typing real code in nine languages. Run a timed or snippet-length test, see your speed and accuracy, and sign in to save results to your account.

## Run locally

Use Node.js 22.18 or later, npm, Python 3.12 or later, and uv.

1. Run `npm ci` and `uv sync --locked`.
2. Copy `.env.example` to `.env.local`. Fill in the URL and anon key for a local or development Supabase project. The browser and FastAPI both use these settings.
3. Apply the migration in `supabase/migrations` to that project. With a linked development project and the Supabase CLI, use `supabase db push`.
4. Start FastAPI and Next.js in separate terminals.

```sh
uv run --locked --env-file .env.local uvicorn api.index:app --reload --port 8000
```

```sh
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Next.js forwards `/api/py/*` to `FASTAPI_DEV_ORIGIN` when the variable is set in `.env.local`.

For auth, enable email sign-in and configure GitHub and Google in Supabase if you use those providers. Allow the app’s `/auth/callback` URL in Supabase Auth, including the password recovery destination `/auth/callback?next=%2Freset-password%2Fupdate`. Add the appropriate URLs for localhost and each deployed origin. Open confirmation and recovery links in the same browser that started the request.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
uv run --locked python -m unittest discover -s tests -p test_api.py -v
```

The API tests use stubbed Supabase responses. With both development servers running, `curl http://localhost:3000/api/py/index` should return `{"status":"ok"}`.

## Preview and release

Review the migration against the target Supabase project's existing tables and auth triggers before applying it. Apply it before deploying this branch. Configure the two Supabase environment variables in Vercel and leave `FASTAPI_DEV_ORIGIN` unset so Vercel routes `/api/py/*` through `vercel.json`.

In a Vercel preview, sign in, complete a test, and check that the UI confirms the save. Refresh the account page and compare the stored result. Check the matching language and mode in the leaderboard. Also check guest access, email confirmation, password recovery, and a failed save followed by a retry.

The leaderboard lists one best qualifying score per player for the selected filters. It excludes zero-WPM results, accuracy below 50%, and durations outside 1–300 seconds. Scores are measured in the browser and checked for valid ranges when saved.
