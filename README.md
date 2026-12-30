# Swizzle HQ

Private workspace for the Swizzle beverage studio. Both members use their own account and work with the same references, recipes, milestones and final decisions.

## Activate the shared workspace

1. Create or open a Supabase project. Link it with `supabase link --project-ref PROJECT_REF`, then apply the migration with `supabase db push`. Alternatively, run the migration SQL in the Supabase SQL Editor.
2. In **Authentication → Users**, create an email/password account for each member. Disable public sign-ups in production. Run the SQL below as an administrator with the two user IDs from Supabase.

   ```sql
   insert into public.members (user_id, display_name)
   values ('JEFRI_USER_UUID', 'Jefri'), ('DHIKA_USER_UUID', 'Dhika')
   on conflict (user_id) do update set display_name = excluded.display_name;
   ```

3. In **Vercel → Project Settings → Environment Variables**, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for Production and any intended preview environment. Use the Supabase anon or publishable key.
4. Redeploy the latest commit after setting the variables. Jefri and Dhika can sign in on the same URL. Create an entry with one account and reload with the other account to verify shared access.

The workspace starts empty. Previous demo entries are browser-local and are not imported into the shared workspace.

## Local development

Use Node.js 22+ and run `npm ci`. Copy `.env.example` to `.env.local` and fill in the two Supabase settings. For a new local database, run `supabase start` and `supabase db reset` before creating the two memberships. Start Next.js with `npm run dev`.

Run `npm run lint`, `npm run build`, and `npm run typecheck`. The first build generates the required Next.js type declarations.

## Founder workspace

The redesign uses the existing members, items and private swizzle bucket. No additional migration or credentials are needed for an existing installation with the policies above. Deploy main using the existing Vercel integration. Check that a non-member cannot read items and verify a second founder can see a new record after switching back to the tab or waiting 30 seconds. Editing pauses automatic refresh. If an entry changed, copy your draft and reload.

### Import the forecast

After signing in, open Financial Studio and choose the original Swizzle XLSX. The browser reads Assumptions and Expenses from the supplied workbook layout. Check the preview, then choose Save shared version. Each save appends a separate item. The latest version drives the overview. Older versions can be previewed and saved again. Use decimal fractions for rates and an Excel date serial for the start of the month. The forecast covers startup and 36 calendar months, with no holiday adjustments. Operations logs are separate from the model.

Keep financial workbooks, baseline JSON, exports and private uploads out of Git. Files under public/concepts are downloadable concept artwork. Upload private brand material through Brand Kit.

Run npm test with Node 22.18+ for model checks.

## Sign-in and collaboration

Sign in with a separate Supabase Auth account per founder. A returning session shows the signed-in email and a confirmation panel. Use Switch account before handing off a shared device. The members display name takes precedence for Jefri and Dhika. A generic legacy name prompts the signed-in user to confirm their display name and stores it in their own Auth metadata. This preference does not grant membership. Never use one shared account for two people.

Activity history is stored with each item for new changes. Display names and timestamps in the feed are for collaboration, not a tamper-resistant audit log. Historical edits without a known editor remain unattributed. Task photos use the existing private bucket.

Live assumptions affect the draft. Daily cups adjust demand per hour before ramps and capacity limits. Days open adjusts weekday and weekend opening rates using the selected calendar month. Live labor edits apply to both carts by default. Uncheck Apply to both carts to edit only the primary cart. Existing rates stay unchanged until edited. Unit economics and payment fees are shared across carts and scenarios. Save scenario before navigating away to retain a draft.
