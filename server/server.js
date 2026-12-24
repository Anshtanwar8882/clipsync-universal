const { WebSocketServer, WebSocket } = require('ws');
const http = require('http');
const os = require('os');

const PORT = 8080;
const server = http.createServer((req, res) => {
    if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', service: 'ClipSync Server' }));
        return;
    }
    res.writeHead(404);
    res.end();
});

const wss = new WebSocketServer({ server });
const clients = new Set();
const clipboardHistory = [];

wss.on('connection', (ws, req) => {
    const clientIp = req.socket.remoteAddress;
    clients.add(ws);
    console.log(`[+] Client connected from ${clientIp}. Total connected: ${clients.size}`);

    // Send latest history snapshot to newly connected device
    ws.send(JSON.stringify({ type: 'HISTORY', payload: clipboardHistory }));

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message.toString());
            console.log(`[Sync] Received item: "${data.content.substring(0, 40)}..." from ${data.device || 'Unknown device'}`);
            
            // Add to history
            clipboardHistory.unshift(data);
            if (clipboardHistory.length > 50) clipboardHistory.pop();

            // Broadcast to all other connected clients
            for (const client of clients) {
                if (client !== ws && client.readyState === WebSocket.OPEN) {
                    client.send(JSON.stringify({ type: 'CLIPBOARD_UPDATE', payload: data }));
                }
            }
        } catch (e) {
            console.error('Failed to parse incoming message:', e);
        }
    });

    ws.on('close', () => {
        clients.delete(ws);
        console.log(`[-] Client disconnected. Remaining: ${clients.size}`);
    });
});

function getLocalIpAddresses() {
    const interfaces = os.networkInterfaces();
    const ips = [];
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                ips.push(iface.address);
            }
        }
    }
    return ips;
}

server.listen(PORT, () => {
    console.log('====================================================');
    console.log(`🚀 ClipSync Universal Server is running on port ${PORT}`);
    console.log('Local Network IP Addresses for Mobile / Peer connection:');
    getLocalIpAddresses().forEach(ip => {
        console.log(`   👉 ws://${ip}:${PORT}/ws`);
    });
    console.log('====================================================');
});
