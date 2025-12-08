import { status } from "minecraft-server-util";

async function testServer() {
  const servers = [
    { name: "Hypixel", ip: "mc.hypixel.net", port: 25565 },
    { name: "Mineplex", ip: "us.mineplex.com", port: 25565 },
  ];

  for (const server of servers) {
    try {
      console.log(`\n🔍 Testing ${server.name} (${server.ip}:${server.port})...`);
      const startTime = Date.now();
      
      const response = await status(server.ip, server.port, {
        timeout: 10000,
      });

      const latency = Date.now() - startTime;

      console.log(`✅ ${server.name} is ONLINE!`);
      console.log(`   Players: ${response.players.online}/${response.players.max}`);
      console.log(`   Version: ${response.version.name}`);
      console.log(`   Latency: ${latency}ms`);
      console.log(`   MOTD: ${response.motd.clean}`);
    } catch (error: any) {
      console.log(`❌ ${server.name} is OFFLINE or unreachable`);
      console.log(`   Error: ${error.message}`);
      console.log(`   Code: ${error.code || "N/A"}`);
    }
  }
}

testServer().catch(console.error);

