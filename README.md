# ClipSync Universal 🚀

A lightning-fast, privacy-focused cross-platform clipboard sync tool for the local network. Sync your clipboard across Windows, Linux, macOS, Android, and iOS without any cloud dependencies.

## 🌟 Features
- **Zero Cloud:** All data stays on your local Wi-Fi.
- **Cross-Platform:** Works on Desktop (Node.js/Go) and Mobile (Flutter).
- **Fast:** Instant synchronization via WebSockets.
- **History:** Keeps track of your last 50 clipboard items.

## 📂 Project Structure
- `/server`: The Node.js WebSocket server (desktop daemon).
- `/client-app`: (Coming Soon) The Flutter cross-platform mobile & desktop app.

## 🚀 Quick Start (Server)
1. Navigate to the `server` directory.
2. Install dependencies: `npm install`.
3. Start the server: `node server.js`.
4. Use the displayed IP address to connect your devices.

## 🛠️ Roadmap
- [ ] Implement mDNS for auto-discovery (no IP typing).
- [ ] Add AES-256 encryption for payloads.
- [ ] Build the Flutter client UI.
- [ ] Add system tray support for the desktop daemon.

## 📄 License
MIT
