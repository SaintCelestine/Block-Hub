# Render Deployment Guide

Complete step-by-step guide to deploy Block Hub to Render.

## Prerequisites

1. **GitHub Repository**: Your code should be pushed to GitHub (✅ Already done!)
2. **Supabase Account**: Database is already set up
3. **Google Cloud Console**: OAuth credentials are already configured
4. **Render Account**: Sign up at [render.com](https://render.com) (free tier available)

## Step 1: Get Supabase Connection Pooling URL

For production, you **must** use the Connection Pooling URL (not the direct connection):

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to **Settings** → **Database**
4. Scroll to **Connection Pooling**
5. Copy the **Connection Pooling** connection string
   - It looks like: `postgresql://postgres.xxx:6543/postgres?pgbouncer=true`
   - **Important**: Use port `6543` (not 5432) and include `?pgbouncer=true`

## Step 2: Update Google OAuth Redirect URI

Before deploying, add your Render URL to Google OAuth:

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Navigate to **APIs & Services** → **Credentials**
3. Click on your OAuth 2.0 Client ID
4. Under **Authorized redirect URIs**, add:
   ```
   https://your-app-name.onrender.com/api/auth/google/callback
   ```
   (Replace `your-app-name` with your actual Render service name)

## Step 3: Create Render Web Service

1. **Log in to Render**
   - Go to [dashboard.render.com](https://dashboard.render.com)
   - Sign up or log in with GitHub

2. **Create New Web Service**
   - Click **"New +"** → **"Web Service"**
   - Connect your GitHub repository: `SaintCelestine/Block-Hub`
   - Select the repository

3. **Configure Service Settings**

   **Basic Settings:**
   - **Name**: `block-hub` (or your preferred name)
   - **Region**: Choose closest to your users (e.g., `Oregon (US West)`)
   - **Branch**: `main`
   - **Root Directory**: Leave empty (root is fine)

   **Build & Deploy:**
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   
   **Note**: Make sure `NODE_ENV` is set to `production` in environment variables (Render sets this automatically, but you can also set it explicitly)

   **Advanced Settings** (click to expand):
   - **Auto-Deploy**: `Yes` (deploys on every push to main)

## Step 4: Set Environment Variables

In Render dashboard, go to your service → **Environment** tab, add:

### Required Variables:

```env
# Database (use Connection Pooling URL from Supabase)
DATABASE_URL=postgresql://postgres.xxx:6543/postgres?pgbouncer=true

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Session Secret (generate a random string)
SESSION_SECRET=your-random-secret-key-here-minimum-32-characters

# Base URL (will be your Render URL)
BASE_URL=https://your-app-name.onrender.com

# Node Environment
NODE_ENV=production

# Optional: Port (Render sets this automatically, but you can override)
PORT=10000
```

### How to Generate SESSION_SECRET:

Run this command locally:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Or use an online generator: [randomkeygen.com](https://randomkeygen.com)

### Important Notes:
- **DATABASE_URL**: Must be the **Connection Pooling** URL (port 6543)
- **BASE_URL**: Update this after your first deploy to get the actual URL
- **SESSION_SECRET**: Use a strong random string (32+ characters)

## Step 5: Deploy and Run Migrations

1. **First Deploy**
   - Click **"Create Web Service"** in Render
   - Render will start building your app
   - Wait for the build to complete (5-10 minutes)

2. **Get Your App URL**
   - After deployment, Render will give you a URL like: `https://block-hub.onrender.com`
   - Copy this URL

3. **Update BASE_URL**
   - Go to your service → **Environment**
   - Update `BASE_URL` to your actual Render URL
   - Render will automatically redeploy

4. **Update Google OAuth Redirect URI**
   - Go back to Google Cloud Console
   - Update the redirect URI with your actual Render URL
   - Save changes

5. **Run Database Migrations**

   **Option A: Using Render Shell (Recommended)**
   - In Render dashboard, go to your service
   - Click **"Shell"** tab
   - Run:
     ```bash
     npm run db:push
     ```
   - This will create all database tables

   **Option B: Using Local Machine**
   - Temporarily set `DATABASE_URL` in your local `.env` to the Supabase connection pooling URL
   - Run: `npm run db:push`
   - This will create tables in your Supabase database

## Step 6: Verify Deployment

1. **Check Health**
   - Visit your Render URL: `https://your-app-name.onrender.com`
   - You should see the Block Hub landing page

2. **Test Authentication**
   - Click "Увійти" (Sign In)
   - Try Google OAuth login
   - Should redirect to Google and back

3. **Test Database**
   - Try accessing `/api/servers` (should return empty array `[]`)
   - Check Render logs for any database errors

4. **Check Logs**
   - In Render dashboard → **Logs** tab
   - Look for any errors or warnings
   - Should see: `serving on port 10000` (or your PORT)

## Step 7: Configure WebSockets (Important!)

Render supports WebSockets, but you need to ensure:

1. **Port Configuration**
   - Render automatically sets `PORT` environment variable
   - Your server should use `process.env.PORT || 5000`
   - ✅ Already configured in `server/index.ts`

2. **WebSocket Path**
   - Your WebSocket endpoint is: `/ws`
   - This should work automatically on Render

3. **Verify WebSocket Connection**
   - Open browser DevTools → Network → WS tab
   - You should see a WebSocket connection to `/ws`
   - Status should be "101 Switching Protocols"

## Troubleshooting

### Build Fails

**Error: "Cannot find module"**
- Check that all dependencies are in `package.json`
- Run `npm install` locally to verify

**Error: "TypeScript errors"**
- Run `npm run check` locally to find errors
- Fix TypeScript errors before deploying

### Database Connection Fails

**Error: "connect ETIMEDOUT"**
- Make sure you're using **Connection Pooling URL** (port 6543)
- Check Supabase project is active
- Verify `DATABASE_URL` is set correctly in Render

**Error: "password authentication failed"**
- Double-check your Supabase password
- Make sure connection string is correct

### OAuth Not Working

**Error: "redirect_uri_mismatch"**
- Make sure redirect URI in Google Console matches exactly:
  - `https://your-app-name.onrender.com/api/auth/google/callback`
- Check `BASE_URL` environment variable is set correctly

### WebSocket Not Working

**WebSocket connection fails**
- Check Render logs for WebSocket errors
- Verify `PORT` environment variable is set
- Make sure your server is listening on the correct port

### App Shows Blank Page

**Check:**
1. Build completed successfully
2. No JavaScript errors in browser console
3. Static files are being served correctly
4. Check Render logs for errors

## Render-Specific Considerations

### Free Tier Limitations

- **Spins down after 15 minutes of inactivity**
- First request after spin-down takes ~30 seconds
- **Solution**: Use a paid plan or set up a cron job to ping your app

### Auto-Deploy

- Render automatically deploys on every push to `main` branch
- You can disable this in service settings
- Manual deploys available in dashboard

### Environment Variables

- All environment variables are encrypted
- Changes require a redeploy
- Use **Environment Groups** for shared variables across services

### Logs

- Access logs in Render dashboard → **Logs** tab
- Logs are retained for a limited time (varies by plan)
- Use external logging service for long-term storage

## Post-Deployment Checklist

- [ ] App loads at Render URL
- [ ] Database migrations completed
- [ ] Google OAuth login works
- [ ] WebSocket connection established (check browser DevTools)
- [ ] Can create/read servers (if admin)
- [ ] Real-time updates work (player counts update automatically)
- [ ] Static assets load correctly
- [ ] No errors in Render logs

## Updating Your App

After making changes:

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Your changes"
   git push origin main
   ```

2. **Render Auto-Deploys**
   - Render detects the push
   - Automatically starts a new build
   - Deploys when build completes

3. **Monitor Deployment**
   - Watch the **Logs** tab in Render
   - Check for build/deploy errors
   - Verify new version is live

## Cost Estimate

**Free Tier:**
- Web Service: Free (with spin-down)
- PostgreSQL: Not needed (using Supabase)
- **Total: $0/month**

**Starter Plan ($7/month):**
- Always-on web service
- Better performance
- No spin-down delays

## Support

- **Render Docs**: [render.com/docs](https://render.com/docs)
- **Render Support**: [render.com/support](https://render.com/support)
- **Supabase Docs**: [supabase.com/docs](https://supabase.com/docs)

---

**Ready to deploy?** Follow the steps above and your Block Hub will be live! 🚀

