import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

async function demo() {
  console.log("🚀 Starting MCP-MQTT demo...\n");

  const transport = new StdioClientTransport({
    command: "node",
    args: ["dist/index.js"],
    env: { ...process.env, MQTT_BROKER_URL: "mqtt://localhost:1883" },
  });

  const client = new Client({ name: "demo-client", version: "1.0.0" });
  await client.connect(transport);
  console.log("✅ Connected to MCP-MQTT server\n");

  // Wait for MQTT to discover topics
  await new Promise((r) => setTimeout(r, 3000));

  // 1. List topics
  console.log("━━━ TEST 1: List Topics ━━━");
  const topics = await client.callTool({ name: "mqtt_list_topics", arguments: {} });
  console.log(topics.content[0].text + "\n");

  // 2. Get latest temperature
  console.log("━━━ TEST 2: Get Latest Temperature ━━━");
  const temp = await client.callTool({
    name: "mqtt_get_latest",
    arguments: { topic: "devices/temp-001/temperature" },
  });
  console.log(temp.content[0].text + "\n");

  // 3. Get latest location
  console.log("━━━ TEST 3: Get Latest Location ━━━");
  const loc = await client.callTool({
    name: "mqtt_get_latest",
    arguments: { topic: "devices/loc-001/location" },
  });
  console.log(loc.content[0].text + "\n");

  // 4. Subscribe live for 6 seconds
  console.log("━━━ TEST 4: Subscribe to all devices (6s) ━━━");
  const sub = await client.callTool({
    name: "mqtt_subscribe",
    arguments: { topic: "devices/#", duration_seconds: 6 },
  });
  console.log(sub.content[0].text + "\n");

  // 5. Publish a command
  console.log("━━━ TEST 5: Publish reboot command ━━━");
  const pub = await client.callTool({
    name: "mqtt_publish",
    arguments: { topic: "devices/loc-001/cmd", message: '{"action":"reboot"}' },
  });
  console.log(pub.content[0].text + "\n");

  // 6. List resources
  console.log("━━━ TEST 6: List Resources ━━━");
  const resources = await client.listResources();
  for (const r of resources.resources) {
    console.log(`  📦 ${r.uri} — ${r.name}`);
  }
  console.log();

  // 7. Read device list resource
  console.log("━━━ TEST 7: Read devices resource ━━━");
  const devicesRes = await client.readResource({ uri: "mqtt://devices" });
  console.log(devicesRes.contents[0].text + "\n");

  console.log("🎉 Demo complete!");
  await client.close();
  process.exit(0);
}

demo().catch((err) => {
  console.error("Demo failed:", err);
  process.exit(1);
});
