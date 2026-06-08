import { spawn } from "node:child_process";
import dgram from "node:dgram";

const PORT = 5005;
const server = dgram.createSocket("udp4");

let streamingProcess = null;
let timeoutTimer = null;
let clientInfo = null;

function stopStreaming() {
  if (streamingProcess) {
    streamingProcess.kill();
    streamingProcess = null;
  }
  if (timeoutTimer) {
    clearTimeout(timeoutTimer);
    timeoutTimer = null;
  }
  clientInfo = null;
  console.log("Streaming stopped.");
}

function resetTimeout() {
  if (timeoutTimer) clearTimeout(timeoutTimer);
  timeoutTimer = setTimeout(() => {
    console.log("Client timeout (inactive).");
    stopStreaming();
  }, 5000);
}

server.on("message", (msg, rinfo) => {
  const command = msg.toString().trim();

  if (command === "START") {
    if (streamingProcess) return resetTimeout();

    console.log(`Request from ${rinfo.address}:${rinfo.port}. Starting stream...`);
    clientInfo = { address: rinfo.address, port: rinfo.port };

    streamingProcess = spawn("arecord", ["-D", "plughw:1", "-f", "S32_LE", "-r", "48000", "-c", "2", "-t", "raw"]);
    streamingProcess.stdout.on("data", (chunk) => clientInfo !== null && server.send(chunk, clientInfo.port, clientInfo.address));
    streamingProcess.stderr.on("data", (data) => console.error(`arecord: ${data}`));
    streamingProcess.on("close", () => stopStreaming());
    streamingProcess.on("error", (error) => console.error(`arecord: ${error}`));

    resetTimeout();
  } else if (command === "STOP") {
    console.log(`STOP command from ${rinfo.address}`);
    stopStreaming();
  } else if (command === "PING") {
    resetTimeout();
  } else {
    console.error(`Unknown command: ${command}`);
    return;
  }
});

server.on("listening", () => console.log(`Server listening on ${PORT}`));

server.bind(PORT);
