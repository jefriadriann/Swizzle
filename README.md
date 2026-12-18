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

## Backlog

- Cost per serving
- Cart supplier quote comparison
