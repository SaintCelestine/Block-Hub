# Minecraft Server Listing Website

## Overview
A fullstack Minecraft server listing website built for coursework with user authentication, server browsing, favorites, and an admin panel.

## Tech Stack
- **Frontend**: React + Vite + Tailwind CSS + Shadcn UI
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Replit Auth (OpenID Connect)

## Project Structure
```
├── client/src/
│   ├── components/      # Reusable UI components
│   ├── pages/           # Page components
│   ├── hooks/           # Custom React hooks
│   └── lib/             # Utilities
├── server/
│   ├── routes.ts        # API endpoints
│   ├── storage.ts       # Database operations
│   ├── replitAuth.ts    # Authentication
│   └── db.ts            # Database connection
└── shared/
    └── schema.ts        # Database schema & types
```

## Database Schema
- **users**: User accounts (Replit Auth)
- **sessions**: Session storage
- **servers**: Minecraft server listings
- **serverTags**: Categories/tags for servers
- **serverToTags**: Many-to-many junction table
- **favorites**: User's favorite servers

## Features
1. **Public Pages**:
   - Landing page with featured servers and stats
   - Server browsing with search, filter, and sort
   - Server detail page with full info

2. **Authenticated Features**:
   - Add/remove favorite servers
   - Home dashboard with favorites

3. **Admin Panel** (first user becomes admin):
   - CRUD operations for servers
   - CRUD operations for tags
   - View all users

## Running the App
```bash
npm run dev        # Start development server
npm run db:push    # Push schema changes to database
```

## API Endpoints
- `GET /api/servers` - List all servers
- `GET /api/servers?featured=true` - Featured servers
- `GET /api/servers/:id` - Single server
- `GET /api/tags` - List all tags
- `GET /api/stats` - Server/player stats
- `GET /api/favorites` - User's favorites (auth required)
- `POST /api/favorites` - Add favorite (auth required)
- `DELETE /api/favorites/:serverId` - Remove favorite (auth required)
- Admin routes require admin role

## User Preferences
- Dark mode enabled by default
- Gaming-style green accent colors
