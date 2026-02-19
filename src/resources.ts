import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { cache } from "./cache.js";

export function registerResources(server: McpServer): void {
  // List all discovered devices
  server.resource(
    "devices-list",
    "mqtt://devices",
    {
      description: "List all discovered IoT devices from MQTT topics",
      mimeType: "application/json",
    },
    async () => {
      const topics = cache.getTopics();
      // Extract unique device IDs from topics like "devices/{id}/..."
      const deviceIds = new Set<string>();
      for (const topic of topics) {
        const match = topic.match(/^devices\/([^/]+)/);
        if (match) deviceIds.add(match[1]);
      }

      const devices = Array.from(deviceIds).map((id) => {
        const statusMsg = cache.get(`devices/${id}/status`);
        const latestMessages = cache.getByPrefix(`devices/${id}/`);
        return {
          id,
          topics: latestMessages.map((m) => m.topic),
          lastSeen: statusMsg
            ? new Date(statusMsg.timestamp).toISOString()
            : null,
        };
      });

      return {
        contents: [
          {
            uri: "mqtt://devices",
            mimeType: "application/json",
            text: JSON.stringify({ devices, count: devices.length }, null, 2),
          },
        ],
      };
    }
  );

  // Device status by ID (template resource)
  server.resource(
    "device-status",
    "mqtt://device/{id}/status",
    {
      description: "Get the last known status of a specific device",
      mimeType: "application/json",
    },
    async (uri, _params) => {
      // Extract device ID from the URI: mqtt://device/{id}/status
      const id = uri.pathname
        .replace(/^\/\//, "")
        .replace(/^device\//, "")
        .replace(/\/status$/, "");

      const statusMsg = cache.get(`devices/${id}/status`);
      const allMessages = cache.getByPrefix(`devices/${id}/`);

      const deviceData: Record<string, unknown> = { id, online: false };

      if (statusMsg) {
        try {
          deviceData.status = JSON.parse(statusMsg.payload);
        } catch {
          deviceData.status = statusMsg.payload;
        }
        deviceData.online = true;
        deviceData.lastSeen = new Date(statusMsg.timestamp).toISOString();
      }

      deviceData.readings = {};
      for (const msg of allMessages) {
        const key = msg.topic.replace(`devices/${id}/`, "");
        try {
          (deviceData.readings as Record<string, unknown>)[key] = JSON.parse(
            msg.payload
          );
        } catch {
          (deviceData.readings as Record<string, unknown>)[key] = msg.payload;
        }
      }

      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(deviceData, null, 2),
          },
        ],
      };
    }
  );
}
