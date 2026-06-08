import { spawn, exec } from "node:child_process";
import dgram from "node:dgram";
import process from "node:process";

const PI_IP = process.argv[2];
const PORT = 5005;
const SINKNAME = "RaspiVirtualMic";
const SOURCENAME = "RaspiMic";
const client = dgram.createSocket("udp4");

if (!PI_IP) {
  console.error("Gunakan: node client.js <IP_RASPI>");
  process.exit(1);
}

const virtualMic = spawn("pacat", ["--playback", `--device=${SINKNAME}`, "--format=s32le", "--rate=48000", "--channels=2", "--latency-msec=200", "--raw"]);

// Load module PulseAudio
exec(`pactl load-module module-null-sink sink_name=${SINKNAME} sink_properties=device.description="${SINKNAME}"`);
exec(`pactl load-module module-remap-source master=${SINKNAME}.monitor source_name=${SOURCENAME} source_properties=device.description="${SOURCENAME}"`);

let lastDataTime = Date.now();

client.on("message", (msg) => {
  lastDataTime = Date.now();
  virtualMic.stdin.write(msg);
});

client.send(Buffer.from("START"), PORT, PI_IP);
console.log(`Connecting to Pi (${PI_IP}) on port ${PORT} to stream 32-bit (s32le)...`);

const monitorInterval = setInterval(() => {
  const now = Date.now();

  if (now - lastDataTime > 3000) {
    console.log("Connection lost, restarting...");
    client.send(Buffer.from("START"), PORT, PI_IP);
    lastDataTime = now;
    return;
  }
  client.send(Buffer.from("PING"), PORT, PI_IP);
}, 2000);

virtualMic.stderr.on("data", (data) => {
  console.error(`Player: ${data}`);
});

process.on("SIGINT", () => {
  console.log("\nStopping...");
  clearInterval(monitorInterval);
  client.send(Buffer.from("STOP"), PORT, PI_IP);

  setTimeout(() => {
    exec(`pactl unload-module module-remap-source &> /dev/null`);
    exec(`pactl unload-module module-null-sink &> /dev/null`);
    virtualMic.kill();
    client.close();
    process.exit();
  }, 200);
});
