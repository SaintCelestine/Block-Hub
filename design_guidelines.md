# Design Guidelines: Minecraft Server Listing Platform

## Design Approach
**Reference-Based Hybrid**: Drawing inspiration from modern gaming communities (Discord, Steam Community) combined with clean SaaS aesthetics (Vercel, Linear) for the admin panel. The public-facing pages should feel energetic and gaming-focused, while the admin interface prioritizes efficiency.

## Typography System

**Font Families** (via Google Fonts):
- Primary: Inter (UI elements, body text, admin panel)
- Display: Space Grotesk (headings, server names, hero titles)

**Type Scale**:
- Hero Heading: text-6xl font-bold (Space Grotesk)
- Page Titles: text-4xl font-bold
- Section Headers: text-2xl font-semibold
- Server Names: text-xl font-bold (Space Grotesk)
- Body Text: text-base font-normal
- Metadata/Labels: text-sm font-medium
- Small Print: text-xs

## Layout System

**Spacing Primitives**: Use Tailwind units of 2, 4, 6, 8, 12, and 16
- Component padding: p-4 to p-6
- Section spacing: py-12 to py-16
- Card gaps: gap-6 to gap-8
- Inline spacing: space-x-2 to space-x-4

**Container Strategy**:
- Full-width sections: w-full with max-w-7xl mx-auto px-6
- Content sections: max-w-6xl
- Admin panels: max-w-full (sidebar + content layout)

## Component Library

### Navigation
**Public Header**: 
- Sticky navigation with backdrop blur
- Logo left, primary nav center, auth buttons right
- Icons from Heroicons
- Mobile: hamburger menu with slide-out drawer

**Admin Sidebar**:
- Fixed left sidebar (w-64)
- Collapsible on mobile
- Icon + label navigation items
- Active state with subtle background treatment
- Bottom section for user profile

### Hero Section (Homepage)
**Layout**: Full-screen hero with dramatic visual impact
- Large heading: "Discover the Best Minecraft Servers"
- Search bar prominent in center with autocomplete
- Server count badge/metric ("10,000+ servers listed")
- Background: Large hero image showing Minecraft landscape/server community scene
- Image overlay: subtle gradient for text readability

### Server Cards
**Design**: Minecraft-themed cards with server information
- Server icon/logo (64x64px) top-left
- Server name (Space Grotesk, bold)
- Player count indicator with icon (e.g., "245/500 online")
- Server IP with copy-to-clipboard button
- Tags/categories as pills (rounded-full badges)
- Version badge (e.g., "1.20.4")
- Hover state: subtle lift effect with shadow

**Grid Layout**:
- Desktop: 3 columns (grid-cols-3)
- Tablet: 2 columns (md:grid-cols-2)
- Mobile: 1 column

### Search & Filters
**Search Bar**:
- Large, prominent input with search icon
- Autocomplete dropdown with server suggestions
- Clear button when active

**Filter Panel**:
- Sidebar or top bar with filter chips
- Categories: Survival, Creative, PvP, Minigames, etc.
- Version filter dropdown
- Player count range slider
- "Active filters" display with clear options

### Server Detail Page
**Layout**: Two-column split on desktop
- Left: Main content (description, rules, features)
- Right: Sticky sidebar with quick info (IP, connect button, player stats)
- Image gallery/screenshots in masonry grid
- Staff list with avatar cards
- Vote/favorite buttons prominently displayed

### Admin Panel
**Dashboard**:
- Clean, data-focused design
- Stats cards in 4-column grid (total servers, users, votes, new today)
- Recent activity table with actions
- Quick action buttons

**CRUD Forms**:
- Single column forms with clear field labels
- Input groups with validation states
- Server icon upload with preview
- Tag selector with multi-select chips
- Rich text editor for server descriptions
- Action buttons: primary (save), secondary (cancel), danger (delete)

### Authentication Pages
**Login/Register**:
- Centered card layout (max-w-md)
- Large form with social login buttons at top
- Divider: "or continue with email"
- Toggle between login/register
- Background: subtle gaming-themed image with overlay

### Lists & Tables
**Server List Table** (Admin):
- Sortable columns (name, players, created date, status)
- Row actions: edit, delete, view icons
- Pagination with page numbers
- Bulk selection checkboxes
- Status indicators (active, pending, suspended)

## Images

**Hero Image**: 
Epic Minecraft landscape screenshot showing a vibrant community build or server hub with multiple players visible. Should convey scale and activity. Place as full-width background in hero section with gradient overlay.

**Server Thumbnails/Icons**:
64x64px server logos/icons in each server card. Placeholder: Minecraft grass block icon.

**Server Detail Screenshots**:
Masonry grid of 4-6 gameplay screenshots showing server features, builds, and community. Aspect ratios can vary (16:9, 4:3, square).

**Admin Panel**:
No decorative images. Focus on data visualization and clean interface.

## Animations
**Minimal & Purposeful**:
- Card hover: scale-105 transition-transform
- Button press: subtle scale-95 active state
- Page transitions: fade-in opacity
- No scroll-triggered animations
- Loading states: simple spinner, no elaborate animations

## Key UI Patterns
- Pill badges for tags (rounded-full with px-3 py-1)
- Icon + text buttons throughout
- Toast notifications for actions
- Modal overlays for confirmations
- Dropdown menus with keyboard navigation
- Clipboard copy with success feedback
- Skeleton loaders for content fetching