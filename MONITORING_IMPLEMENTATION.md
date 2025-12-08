# Minecraft Server Monitoring Implementation

## ✅ What Was Implemented

### 1. Core Monitoring Service (`server/monitor.ts`)
- **`queryServer(server)`** - Queries a single Minecraft server using `minecraft-server-util`
- **`updateServerStatus(serverId)`** - Updates a server's status in the database
- **`checkAllServers()`** - Checks all servers and updates their status
- **`startMonitoring(intervalMinutes)`** - Starts periodic background monitoring

### 2. Background Monitoring
- Automatically starts when the server starts (in non-test environments)
- Checks all servers every **5 minutes** by default
- Can be configured via `MONITOR_INTERVAL_MINUTES` environment variable
- Logs monitoring activity to console

### 3. API Endpoints

#### Check Single Server
```
POST /api/servers/:id/check
```
- **Auth**: Admin only
- **Description**: Manually check and update a single server's status
- **Response**: Updated server data with status information

#### Check All Servers
```
POST /api/admin/check-all-servers
```
- **Auth**: Admin only
- **Description**: Initiates a check of all servers (runs in background)
- **Response**: Confirmation message

### 4. Admin Panel Features

#### "Check All" Button
- Located next to "Add Server" button
- Checks all servers at once
- Shows loading spinner while checking
- Auto-refreshes data after 3 seconds

#### Individual Server Check
- Refresh icon (🔄) button on each server row
- Checks that specific server immediately
- Updates status, player count, and version

#### Auto-Refresh
- Server list automatically refreshes every **30 seconds**
- Keeps data up-to-date without manual refresh

### 5. What Gets Updated

When a server is checked, the following fields are updated:
- ✅ `isOnline` - Whether the server is online
- ✅ `currentPlayers` - Current number of players
- ✅ `maxPlayers` - Maximum players (from server response)
- ✅ `version` - Minecraft version (if available)

## 🔧 Configuration

### Environment Variables

Add to your `.env` file:

```env
# Optional: Change monitoring interval (default: 5 minutes)
MONITOR_INTERVAL_MINUTES=5
```

### How It Works

1. **On Server Start**: Background monitoring automatically begins
2. **Periodic Checks**: Every 5 minutes (configurable), all servers are checked
3. **Manual Checks**: Admins can trigger checks via the admin panel
4. **Real-time Updates**: Frontend auto-refreshes every 30 seconds

## 📊 Monitoring Features

### Server Status Detection
- ✅ Online/Offline detection
- ✅ Player count (current/max)
- ✅ Version detection
- ✅ Connection latency measurement
- ✅ Error handling for unreachable servers

### Error Handling
- Servers that fail to respond are marked as offline
- Errors are logged but don't crash the monitoring system
- Timeout set to 5 seconds per server

## 🚀 Usage

### Automatic Monitoring
Just start your server - monitoring begins automatically!

```bash
npm run dev
```

### Manual Server Check (Admin Panel)
1. Go to Admin Panel
2. Click "Check All" to check all servers
3. Or click the refresh icon (🔄) on any server row to check that server

### API Usage

```javascript
// Check a single server
fetch('/api/servers/1/check', {
  method: 'POST',
  credentials: 'include'
});

// Check all servers
fetch('/api/admin/check-all-servers', {
  method: 'POST',
  credentials: 'include'
});
```

## 📝 Notes

- Monitoring uses the `minecraft-server-util` library
- Servers are checked using the Minecraft Server List Ping protocol
- The monitoring system is non-blocking and won't slow down your API
- Failed checks are logged but don't prevent other servers from being checked
- Player counts and status are updated in real-time as servers are checked

## 🎯 Next Steps (Optional Enhancements)

- [ ] Add server ping history/charts
- [ ] Email notifications when servers go offline
- [ ] WebSocket for real-time updates (instead of polling)
- [ ] Server response time tracking
- [ ] MOTD (Message of the Day) display
- [ ] Server icon/favicon fetching


