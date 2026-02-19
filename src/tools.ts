import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { publish, subscribe, connectMqtt } from "./mqtt-client.js";
import { cache } from "./cache.js";

export function registerTools(server: McpServer): void {
  server.tool(
    "mqtt_publish",
    "Publish a message to an MQTT topic",
    {
      topic: z.string().describe("MQTT topic to publish to"),
      message: z.string().describe("Message payload to publish"),
      retain: z
        .boolean()
        .optional()
        .describe("Whether to retain the message on the broker"),
    },
    async ({ topic, message, retain }) => {
      try {
        await publish(topic, message, retain ?? false);
        return {
          content: [
            {
              type: "text" as const,
              text: `✅ Published to "${topic}": ${message}`,
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            {
              type: "text" as const,
              text: `❌ Failed to publish: ${err}`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  server.tool(
    "mqtt_subscribe",
    "Subscribe to an MQTT topic and collect messages for a duration",
    {
      topic: z
        .string()
        .describe("MQTT topic to subscribe to (supports + and # wildcards)"),
      duration_seconds: z
        .number()
        .optional()
        .describe("How long to listen for messages (default: 5 seconds)"),
    },
    async ({ topic, duration_seconds }) => {
      try {
        const durationMs = (duration_seconds ?? 5) * 1000;
        const collected: { topic: string; payload: string }[] = [];

        await subscribe(
          topic,
          (t, p) => collected.push({ topic: t, payload: p }),
          durationMs
        );

        if (collected.length === 0) {
          return {
            content: [
              {
                type: "text" as const,
                text: `No messages received on "${topic}" within ${duration_seconds ?? 5}s`,
              },
            ],
          };
        }

        const formatted = collected
          .map((m) => `[${m.topic}] ${m.payload}`)
          .join("\n");
        return {
          content: [
            {
              type: "text" as const,
              text: `📨 Received ${collected.length} message(s):\n${formatted}`,
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            { type: "text" as const, text: `❌ Subscribe failed: ${err}` },
          ],
          isError: true,
        };
      }
    }
  );

  server.tool(
    "mqtt_list_topics",
    "List all discovered MQTT topics from the cache",
    {},
    async () => {
      await connectMqtt();
      const topics = cache.getTopics();
      if (topics.length === 0) {
        return {
          content: [
            {
              type: "text" as const,
              text: "No topics discovered yet. The server subscribes to # on connect — try again shortly.",
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: `📋 Discovered ${topics.length} topic(s):\n${topics.map((t) => `  • ${t}`).join("\n")}`,
          },
        ],
      };
    }
  );

  server.tool(
    "mqtt_get_latest",
    "Get the latest cached message for a specific MQTT topic",
    {
      topic: z.string().describe("MQTT topic to retrieve the latest message for"),
    },
    async ({ topic }) => {
      const msg = cache.get(topic);
      if (!msg) {
        return {
          content: [
            {
              type: "text" as const,
              text: `No cached message for "${topic}". It may not have been published yet.`,
            },
          ],
        };
      }

      const age = ((Date.now() - msg.timestamp) / 1000).toFixed(1);
      return {
        content: [
          {
            type: "text" as const,
            text: `📬 Latest on "${topic}" (${age}s ago):\n${msg.payload}`,
          },
        ],
      };
    }
  );
}
