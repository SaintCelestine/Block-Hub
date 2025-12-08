# What is Reactivity?

## Simple Explanation

**Reactivity** means the UI automatically updates when data changes, without you having to refresh the page or click a button.

Think of it like a live scoreboard at a sports game - when the score changes, the numbers on the board update automatically. You don't need to refresh or ask "what's the score now?" - it just updates itself.

## In Your Website

### Before (Not Reactive)
- You open the page and see "Hypixel: 34,000 players"
- Player count changes to 35,000 on the server
- **Your page still shows 34,000** ❌
- You have to manually refresh the page to see the new number

### After (Reactive)
- You open the page and see "Hypixel: 34,000 players"
- Player count changes to 35,000 on the server
- **Your page automatically updates to show 35,000** ✅
- No refresh needed - it happens instantly!

## How It Works in Your App

### 1. **WebSocket Connection**
- Your browser opens a persistent connection to the server
- Like a phone call that stays open, instead of hanging up after each message

### 2. **Server Broadcasts Changes**
- When a server's status is checked (every 1 minute now)
- The server sends a message to ALL connected browsers: "Hey! Server X now has 35,000 players!"

### 3. **Frontend Updates Automatically**
- Your browser receives the message
- React Query cache is updated with new data
- React re-renders the component with new numbers
- You see the update instantly!

## Real-World Example

Imagine you're watching a live stream:
- **Not Reactive**: You have to refresh every few seconds to see new comments
- **Reactive**: New comments appear automatically as they're posted

Your website now works like the reactive version - player counts update automatically!

## What Updates in Real-Time

✅ **Player counts** - When servers are checked, numbers update instantly
✅ **Online/Offline status** - Green/red indicators change automatically
✅ **Total stats** - "X servers, Y players" updates automatically
✅ **Server list** - New servers appear, deleted ones disappear

## Technical Details

- **WebSocket**: Real-time communication channel
- **React Query**: Manages data cache and updates UI when cache changes
- **React**: Re-renders components when data changes

This is true reactivity - the UI responds to data changes automatically!

