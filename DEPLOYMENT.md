# Deployment Guide - Supabase Migration

## ✅ Migration Complete!

Your project has been migrated from SQLite to Supabase (PostgreSQL).

## Changes Made

1. ✅ Removed `better-sqlite3` dependency
2. ✅ Updated to use `pg` (PostgreSQL) driver
3. ✅ Updated schema to use PostgreSQL types:
   - `sqliteTable` → `pgTable`
   - `integer({ mode: "timestamp" })` → `timestamp()`
   - `integer({ mode: "boolean" })` → `boolean()`
   - `integer().primaryKey({ autoIncrement: true })` → `serial().primaryKey()`
4. ✅ Updated database connection to use PostgreSQL pool
5. ✅ Updated Drizzle config for PostgreSQL

## Connection String

Your Supabase connection string has been added to `.env`:
```
DATABASE_URL=postgresql://postgres:77446655@db.xxxrdwfwzqnnuyvcyiij.supabase.co:5432/postgres
```

## Next Steps

### 1. Test Database Connection

If you got a connection timeout, try:

**Option A: Use Connection Pooling (Recommended)**
In Supabase dashboard:
- Go to Project Settings → Database
- Use the "Connection Pooling" connection string instead
- It looks like: `postgresql://postgres.xxx:5432/postgres?pgbouncer=true`

**Option B: Check Firewall**
- Make sure your IP is allowed in Supabase
- Go to Project Settings → Database → Connection Pooling
- Add your IP address if needed

### 2. Run Migrations

Once connected, create the tables:
```bash
npm run db:push
```

### 3. Update Scripts (Optional)

The following scripts still reference SQLite and need updating if you want to use them:
- `script/add-popular-servers.ts`
- `script/reset-admin-password.ts`
- `script/reset-database.ts`

These can be updated to use PostgreSQL if needed, or removed if not used.

### 4. Deploy to Production

When deploying to Render/Vercel/etc:

1. Set `DATABASE_URL` environment variable to your Supabase connection string
2. Make sure to use the **Connection Pooling** URL for production
3. Run migrations as part of your build process or manually after first deploy

## Supabase Dashboard

You can view your data at:
- https://supabase.com/dashboard
- Go to your project → Table Editor

## Troubleshooting

### Connection Timeout
- Try using Connection Pooling URL
- Check if your IP is whitelisted
- Verify the connection string is correct

### Migration Errors
- Make sure `DATABASE_URL` is set correctly
- Check Supabase project is active
- Verify database credentials

## Notes

- Your local SQLite database (`database.sqlite`) is no longer used
- All data will now be stored in Supabase
- The app will work the same way, just with a different database backend

