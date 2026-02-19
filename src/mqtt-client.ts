import mqtt, { MqttClient, IClientOptions } from "mqtt";
import { cache } from "./cache.js";

let client: MqttClient | null = null;
const subscriptionCallbacks = new Map<
  string,
  ((topic: string, payload: string) => void)[]
>();

export function getConnectionConfig(): IClientOptions {
  const url = process.env.MQTT_BROKER_URL || "mqtt://localhost:1883";
  const opts: IClientOptions = {};
  if (process.env.MQTT_USERNAME) opts.username = process.env.MQTT_USERNAME;
  if (process.env.MQTT_PASSWORD) opts.password = process.env.MQTT_PASSWORD;
  return opts;
}

export function getBrokerUrl(): string {
  return process.env.MQTT_BROKER_URL || "mqtt://localhost:1883";
}

export async function connectMqtt(): Promise<MqttClient> {
  if (client?.connected) return client;

  const url = getBrokerUrl();
  const opts = getConnectionConfig();

  return new Promise((resolve, reject) => {
    client = mqtt.connect(url, opts);

    client.on("connect", () => {
      // Subscribe to wildcard for topic discovery
      client!.subscribe("#", { qos: 0 });
      resolve(client!);
    });

    client.on("message", (topic: string, payload: Buffer) => {
      const msg = payload.toString();
      cache.set(topic, msg);

      const cbs = subscriptionCallbacks.get(topic) || [];
      for (const cb of cbs) cb(topic, msg);

      // Also check wildcard subscriptions
      for (const [pattern, handlers] of subscriptionCallbacks.entries()) {
        if (pattern !== topic && topicMatchesPattern(topic, pattern)) {
          for (const cb of handlers) cb(topic, msg);
        }
      }
    });

    client.on("error", (err: Error) => {
      reject(err);
    });

    setTimeout(() => reject(new Error("MQTT connection timeout")), 10000);
  });
}

export function getClient(): MqttClient | null {
  return client;
}

export async function publish(
  topic: string,
  message: string,
  retain = false
): Promise<void> {
  const c = await connectMqtt();
  return new Promise((resolve, reject) => {
    c.publish(topic, message, { retain }, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export async function subscribe(
  topic: string,
  callback: (topic: string, payload: string) => void,
  durationMs = 5000
): Promise<string[]> {
  const c = await connectMqtt();
  const messages: string[] = [];

  c.subscribe(topic, { qos: 0 });

  const wrappedCb = (_t: string, payload: string) => {
    messages.push(payload);
    callback(_t, payload);
  };

  const existing = subscriptionCallbacks.get(topic) || [];
  existing.push(wrappedCb);
  subscriptionCallbacks.set(topic, existing);

  await new Promise((resolve) => setTimeout(resolve, durationMs));

  const cbs = subscriptionCallbacks.get(topic) || [];
  const idx = cbs.indexOf(wrappedCb);
  if (idx >= 0) cbs.splice(idx, 1);

  return messages;
}

function topicMatchesPattern(topic: string, pattern: string): boolean {
  const topicParts = topic.split("/");
  const patternParts = pattern.split("/");

  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i] === "#") return true;
    if (patternParts[i] === "+") continue;
    if (patternParts[i] !== topicParts[i]) return false;
  }
  return topicParts.length === patternParts.length;
}

export async function disconnect(): Promise<void> {
  if (client) {
    client.end();
    client = null;
  }
}
