import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerTools } from "./tools.js";
import { registerResources } from "./resources.js";
import { connectMqtt, disconnect } from "./mqtt-client.js";

const server = new McpServer({
  name: "mcp-mqtt-bridge",
  version: "1.0.0",
});

registerTools(server);
registerResources(server);

async function main(): Promise<void> {
  // Connect to MQTT broker in the background (non-blocking)
  connectMqtt()
    .then(() => console.error("✅ Connected to MQTT broker"))
    .catch((err) => console.error("⚠️ MQTT connection failed:", err.message));

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("🚀 MCP-MQTT Bridge Server running on stdio");

  process.on("SIGINT", async () => {
    await disconnect();
    process.exit(0);
  });
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
