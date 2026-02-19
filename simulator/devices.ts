import mqtt from "mqtt";

const BROKER_URL = process.env.MQTT_BROKER_URL || "mqtt://localhost:1883";

interface Device {
  id: string;
  type: "temperature" | "humidity" | "location" | "motion";
  location: string;
}

const devices: Device[] = [
  { id: "temp-001", type: "temperature", location: "Living Room" },
  { id: "temp-002", type: "temperature", location: "Kitchen" },
  { id: "hum-001", type: "humidity", location: "Bathroom" },
  { id: "hum-002", type: "humidity", location: "Greenhouse" },
  { id: "loc-001", type: "location", location: "Delivery Van" },
  { id: "motion-001", type: "motion", location: "Front Door" },
];

function randomBetween(min: number, max: number, decimals = 1): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function generateReading(device: Device): Record<string, unknown> {
  switch (device.type) {
    case "temperature":
      return {
        value: randomBetween(18, 32),
        unit: "°C",
        location: device.location,
        timestamp: new Date().toISOString(),
      };
    case "humidity":
      return {
        value: randomBetween(30, 90, 0),
        unit: "%",
        location: device.location,
        timestamp: new Date().toISOString(),
      };
    case "location":
      return {
        lat: randomBetween(48.1, 48.3, 4),
        lng: randomBetween(11.5, 11.7, 4),
        speed_kmh: randomBetween(0, 80, 0),
        location: device.location,
        timestamp: new Date().toISOString(),
      };
    case "motion":
      return {
        detected: Math.random() > 0.7,
        confidence: randomBetween(0.5, 1.0, 2),
        location: device.location,
        timestamp: new Date().toISOString(),
      };
  }
}

console.log(`🔌 Connecting to MQTT broker at ${BROKER_URL}...`);
const client = mqtt.connect(BROKER_URL);

client.on("connect", () => {
  console.log("✅ Simulator connected to MQTT broker");
  console.log(`📡 Simulating ${devices.length} devices every 5 seconds\n`);

  // Publish device status on connect
  for (const device of devices) {
    const status = JSON.stringify({
      online: true,
      type: device.type,
      location: device.location,
      firmware: "1.2.3",
    });
    client.publish(`devices/${device.id}/status`, status, { retain: true });
  }

  // Publish readings every 5 seconds
  const tick = () => {
    for (const device of devices) {
      const reading = generateReading(device);
      const topic = `devices/${device.id}/${device.type}`;
      const payload = JSON.stringify(reading);
      client.publish(topic, payload);
      console.log(`  📤 ${topic}: ${payload}`);
    }
    console.log("");
  };

  tick();
  setInterval(tick, 5000);
});

client.on("error", (err) => {
  console.error("❌ MQTT error:", err.message);
  process.exit(1);
});
