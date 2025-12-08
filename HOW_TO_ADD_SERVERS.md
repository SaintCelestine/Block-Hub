# How to Add Servers to Your Directory

## Method 1: Through the Admin Panel (Recommended)

### Steps:

1. **Log in as Admin**
   - Go to `http://localhost:5000/login`
   - Log in with your admin account

2. **Navigate to Admin Panel**
   - Click "Admin Panel" in the header (or go to `/admin`)
   - Make sure you're on the "Servers" tab

3. **Click "Add Server" Button**
   - You'll see a form with the following fields:
     - **Server Name** (required) - e.g., "Hypixel"
     - **IP Address** (required) - e.g., "mc.hypixel.net"
     - **Port** (default: 25565) - Usually 25565 for Java Edition
     - **Description** (optional) - Server description
     - **Version** (optional) - Minecraft version
     - **Max Players** (default: 100)
     - **Current Players** (default: 0) - Will be updated automatically
     - **Icon URL** (optional) - Server icon/logo image URL
     - **Website URL** (optional) - Server website
     - **Discord URL** (optional) - Discord invite link
     - **Tags** (optional) - Select categories/tags
     - **Featured** - Check to feature on homepage

4. **Fill in the Form**
   - For Hypixel example:
     - Name: `Hypixel`
     - IP Address: `mc.hypixel.net`
     - Port: `25565`
     - Description: `The largest Minecraft server network`
     - Website: `https://hypixel.net`
     - Tags: Select relevant tags (create tags first if needed)

5. **Click "Create Server"**
   - The server will be added to your database

6. **Check Server Status**
   - After adding, click the refresh icon (🔄) next to the server
   - Or click "Check All" to check all servers
   - This will update the player count and online status automatically

## Method 2: Popular Servers to Add

Here are some popular Minecraft servers you can add:

### Hypixel
- **Name**: Hypixel
- **IP**: mc.hypixel.net
- **Port**: 25565
- **Website**: https://hypixel.net

### Mineplex
- **Name**: Mineplex
- **IP**: us.mineplex.com
- **Port**: 25565
- **Website**: https://www.mineplex.com

### The Hive
- **Name**: The Hive
- **IP**: play.hivemc.com
- **Port**: 25565

### CubeCraft
- **Name**: CubeCraft Games
- **IP**: play.cubecraft.net
- **Port**: 25565
- **Website**: https://www.cubecraft.net

## Tips

1. **Create Tags First**: Before adding servers, create tags like "Survival", "PvP", "Minigames", etc. in the Admin Panel

2. **Use Check Button**: After adding a server, use the refresh button to automatically fetch:
   - Current player count
   - Max players
   - Online/offline status
   - Minecraft version

3. **Featured Servers**: Check "Featured" to show servers on the homepage

4. **Icon URLs**: You can use server logos from:
   - Server websites
   - Image hosting services
   - Direct links to server favicons

## Automatic Updates

Once added, servers are automatically checked:
- Every 5 minutes (background job)
- When you click the refresh button
- When you click "Check All"

Player counts and status update automatically!

