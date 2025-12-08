import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import path from "path";
import { storage } from "./storage";

// Extend Express Request to include login method
declare global {
  namespace Express {
    interface Request {
      login: (user: any, callback: (err?: any) => void) => void;
    }
  }
}

export async function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  // Using memorystore for session storage
  // Note: For production, consider using a PostgreSQL session store
  // memorystore is a CommonJS module, so we need to use createRequire
  const { createRequire } = await import("module");
  const { pathToFileURL } = await import("url");
  
  // In CJS bundle, import.meta.url is undefined, so we use a workaround
  // createRequire needs a valid file URL, so we create one from process.cwd()
  let require: NodeRequire;
  try {
    // Try to use import.meta.url if available (ESM/development)
    if (typeof import.meta !== 'undefined' && import.meta.url) {
      require = createRequire(import.meta.url);
    } else {
      // Fallback for CJS bundle: create a file URL from process.cwd()
      // This works because createRequire just needs a valid URL to resolve from
      const dummyFileUrl = pathToFileURL(path.resolve(process.cwd(), "package.json"));
      require = createRequire(dummyFileUrl);
    }
  } catch (error) {
    // If all else fails, try with a simple path
    const dummyFileUrl = pathToFileURL(path.resolve(process.cwd(), "package.json"));
    require = createRequire(dummyFileUrl);
  }
  
  const MemoryStore = require("memorystore")(session);
  const sessionStore = new MemoryStore({
    checkPeriod: 86400000, // prune expired entries every 24h
  });
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production", // Only secure in production
      maxAge: sessionTtl,
    },
  });
}

async function upsertUser(profile: any) {
  // Extract name from Google profile
  const firstName = profile.name?.givenName || profile.displayName?.split(" ")[0] || "";
  const lastName = profile.name?.familyName || profile.displayName?.split(" ").slice(1).join(" ") || "";
  
  await storage.upsertUser({
    id: profile.id,
    email: profile.emails?.[0]?.value || "",
    firstName,
    lastName,
    profileImageUrl: profile.photos?.[0]?.value || null,
  });
}

export async function setupAuth(app: Express) {
  // Validate required environment variables
  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new Error("GOOGLE_CLIENT_ID environment variable is required");
  }
  if (!process.env.GOOGLE_CLIENT_SECRET) {
    throw new Error("GOOGLE_CLIENT_SECRET environment variable is required");
  }
  if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET environment variable is required");
  }

  app.set("trust proxy", 1);
  app.use(await getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  // Determine callback URL based on environment
  // For local development, use localhost
  // For production, use BASE_URL or construct from request
  const callbackURL = process.env.GOOGLE_CALLBACK_URL || 
    (process.env.NODE_ENV === "production" 
      ? (process.env.BASE_URL || "https://your-domain.com") + "/api/auth/google/callback"
      : "http://localhost:5000/api/auth/google/callback");

  // Configure Google OAuth Strategy
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        callbackURL,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value || "";
          if (!email) {
            return done(new Error("No email provided by Google"), undefined);
          }

          // Extract name from Google profile
          const firstName = profile.name?.givenName || profile.displayName?.split(" ")[0] || "";
          const lastName = profile.name?.familyName || profile.displayName?.split(" ").slice(1).join(" ") || "";

          // Check if user exists by Google ID first
          let user = await storage.getUser(profile.id);
          
          if (!user) {
            // Check if user exists by email (from email/password registration)
            const existingUserByEmail = await storage.getUserByEmail(email);
            
            if (existingUserByEmail) {
              // User exists with this email but different ID - link the accounts
              // We'll use the existing user ID but update their profile
              user = existingUserByEmail;
              
              // Update the user's profile info (keep existing ID)
              await storage.upsertUser({
                id: existingUserByEmail.id, // Keep existing ID
                email: email,
                firstName: firstName || existingUserByEmail.firstName,
                lastName: lastName || existingUserByEmail.lastName,
                profileImageUrl: profile.photos?.[0]?.value || existingUserByEmail.profileImageUrl,
              });
              
              user = await storage.getUser(existingUserByEmail.id);
            } else {
              // No user exists - create new one
              const allUsers = await storage.getAllUsers();
              const isFirstUser = allUsers.length === 0;
              
              // Create new user with Google ID
              user = await storage.createUser({
                id: profile.id,
                email: email,
                firstName,
                lastName,
                profileImageUrl: profile.photos?.[0]?.value || null,
                isAdmin: isFirstUser,
                passwordHash: null, // OAuth users don't have passwords
              });
            }
          } else {
            // User exists with Google ID - update profile info
            await storage.upsertUser({
              id: profile.id,
              email: email,
              firstName: firstName || user.firstName,
              lastName: lastName || user.lastName,
              profileImageUrl: profile.photos?.[0]?.value || user.profileImageUrl,
            });
            user = await storage.getUser(profile.id);
          }

          if (!user) {
            return done(new Error("Failed to create or retrieve user"), undefined);
          }

          // Return user object for session
          // Use the actual user ID (which might be the existing email/password user's ID)
          const sessionUser = {
            claims: {
              sub: user.id,
              email: user.email,
              first_name: user.firstName,
              last_name: user.lastName,
            },
            access_token: accessToken,
            refresh_token: refreshToken,
            expires_at: Math.floor(Date.now() / 1000) + 3600 * 24 * 7, // 7 days
          };

          return done(null, sessionUser);
        } catch (error) {
          console.error("Error in Google OAuth strategy:", error);
          return done(error as Error, undefined);
        }
      }
    )
  );

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  // Google OAuth login route
  app.get("/api/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));

  // Google OAuth callback route
  app.get(
    "/api/auth/google/callback",
    passport.authenticate("google", { failureRedirect: "/login?error=google_auth_failed" }),
    (req, res) => {
      // Successful authentication, redirect to home
      res.redirect("/");
    }
  );

  // Logout route
  app.get("/api/logout", (req, res) => {
    req.logout(() => {
      res.redirect("/");
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  if (!req.isAuthenticated() || !user?.claims?.sub) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Check if token is expired (if we have expires_at)
  if (user.expires_at) {
    const now = Math.floor(Date.now() / 1000);
    if (now > user.expires_at) {
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }
  }

  return next();
};

export const isAdmin: RequestHandler = async (req, res, next) => {
  const user = req.user as any;
  if (!user?.claims?.sub) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const dbUser = await storage.getUser(user.claims.sub);
  if (!dbUser?.isAdmin) {
    return res.status(403).json({ message: "Forbidden" });
  }

  next();
};

