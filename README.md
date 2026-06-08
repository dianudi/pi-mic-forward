# Pi Mic Forward

Stream audio from a Raspberry Pi microphone to a Linux PC over a network, creating a virtual microphone device on the target machine.

## Features
- **Low Latency:** Uses UDP for fast audio streaming.
- **High Quality:** Streams 32-bit (S32_LE) 48000Hz stereo audio.
- **Virtual Device:** Automatically creates a virtual microphone source (`RaspiMic`) on the client PC using PulseAudio.
- **Auto-Reconnect:** Monitoring system that sends keep-alive pings and restarts the stream if the connection is lost.

## Prerequisites

### On Raspberry Pi (Server)
- **Node.js**
- **ALSA Utilities:** `sudo apt install alsa-utils` (for `arecord`).
- A working microphone. *Note: `server.js` is configured to use `plughw:1`. You may need to adjust this depending on your hardware.*

### On Linux PC (Client)
- **Node.js**
- **PulseAudio Utilities:** `sudo apt install pulseaudio-utils` (for `pacat` and `pactl`).

## Installation

1. Clone the repository on both devices:
   ```bash
   git clone http://github.com/dianudi/raspi-mic-forward.git
   cd pi-mic-forward
   ```

2. The project uses standard Node.js modules, so no extra `npm install` is strictly required unless you add dependencies later.

## Usage

### 1. Start the Server (Raspberry Pi)
Run the server to listen for incoming stream requests:
```bash
npm run start:server
```
The server will wait for a `START` command from a client.

### 2. Start the Client (Linux PC)
Run the client by providing the Raspberry Pi's IP address:
```bash
node client.js <PI_IP_ADDRESS>
```
Example:
```bash
node client.js 192.168.1.10
```

### 3. Using the Microphone
Once connected, a new input device named **"RaspiMic"** will appear in your system's sound settings. You can select this device in any application (Discord, Zoom, OBS, etc.) to use the Raspberry Pi's microphone as your input.

## How it Works
- **Streaming:** The server captures raw audio using `arecord` and sends it as UDP packets to the client.
- **Virtual Sink:** The client uses PulseAudio's `module-null-sink` and `module-remap-source` to create a virtual recording device.
- **Playback:** The received UDP packets are piped into the virtual device using `pacat`.
- **Keep-Alive:** The client sends periodic `PING` commands. If the server doesn't receive a ping for 5 seconds, it stops the `arecord` process to save resources.

## Cleanup
Stopping the client (`Ctrl+C`) will automatically:
1. Send a `STOP` command to the Pi.
2. Unload the PulseAudio modules created during the session.
3. Close the local playback process.

## License
MIT
