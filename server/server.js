const { WebSocketServer, WebSocket } = require('ws');
const http = require('http');
const os = require('os');
const { Bonjour } = require('bonjour-service');
const CryptoJS = require('crypto-js');

const PORT = 8080;
const SHARED_SECRET = 'clipsync-secure-key-123'; // In a real app, this would be user-configured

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

// Encryption Helpers
function encrypt(text) {
    return CryptoJS.AES.encrypt(text, SHARED_SECRET).toString();
}

function decrypt(ciphertext) {
    const bytes = CryptoJS.AES.decrypt(ciphertext, SHARED_SECRET);
    return bytes.toString(CryptoJS.enc.Utf8);
}

wss.on('connection', (ws, req) => {
    const clientIp = req.socket.remoteAddress;
    clients.add(ws);
    console.log(`[+] Client connected from ${clientIp}. Total connected: ${clients.size}`);

    // Send encrypted history to new client
    ws.send(JSON.stringify({ type: 'HISTORY', payload: clipboardHistory }));

    ws.on('message', (message) => {
        try {
            const rawData = JSON.parse(message.toString());
            
            // Decrypt content if it's an update
            let decryptedContent = rawData.content;
            if (rawData.encrypted) {
                decryptedContent = decrypt(rawData.content);
            }

            console.log(`[Sync] Received item: "${decryptedContent.substring(0, 40)}..." from ${rawData.device || 'Unknown'}`);
            
            // Store and Re-encrypt for broadcast
            const broadcastData = {
                ...rawData,
                content: rawData.encrypted ? rawData.content : encrypt(rawData.content),
                encrypted: true,
                timestamp: new Date().toISOString()
            };

            clipboardHistory.unshift(broadcastData);
            if (clipboardHistory.length > 50) clipboardHistory.pop();

            // Broadcast to others
            for (const client of clients) {
                if (client !== ws && client.readyState === WebSocket.OPEN) {
                    client.send(JSON.stringify({ type: 'CLIPBOARD_UPDATE', payload: broadcastData }));
                }
            }
        } catch (e) {
            console.error('Failed to handle message:', e.message);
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
    
    // Advertise service via mDNS
    const bonjour = new Bonjour();
    bonjour.publish({ name: 'ClipSync-Server', type: 'clipsync', port: PORT });
    console.log('📡 mDNS Discovery Active: Devices will find this server automatically.');

    getLocalIpAddresses().forEach(ip => {
        console.log(`   👉 Manual URL: ws://${ip}:${PORT}/ws`);
    });
    console.log('====================================================');
});
