const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { MongoClient } = require('mongodb');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// MongoDB
const url = 'mongodb://localhost:27017';
const client = new MongoClient(url);
const dbName = 'chatDB';

let messagesCollection;

async function start() {
    await client.connect();
    console.log("✅ MongoDB connected");

    const db = client.db(dbName);
    messagesCollection = db.collection('messages');

    // 🔥 Clear old messages automatically
    await messagesCollection.deleteMany({});
    console.log("🗑 Old messages cleared");

    server.listen(4000, () => {
        console.log("🚀 Server running on http://localhost:4000");
    });
}

start();

// 🤖 Bot logic
function getBotReply(message) {
    message = message.toLowerCase();

    if (message.includes("hi") || message.includes("hello")) {
        return "Hello! 👋 How can I help you?";
    }
    if (message.includes("how are you")) {
        return "I'm doing great! 😄";
    }
    if (message.includes("name")) {
        return "I am AI Bot 🤖 (demo version)";
    }
    if (message.includes("project")) {
        return "This is a real-time chat app using Node.js & Socket.io 🚀";
    }

    return "You said: " + message;
}

// Socket
io.on('connection', (socket) => {
    console.log("👤 User connected");

    socket.on('sendMessage', async (data) => {
        if (!data.message || !data.message.trim()) return;

        // User message
        const userMessage = {
            username: data.username,
            message: data.message,
            time: new Date()
        };

        await messagesCollection.insertOne(userMessage);
        io.emit('message', userMessage);

        // Bot reply
        setTimeout(async () => {
            const botReply = getBotReply(data.message);

            const botMessage = {
                username: "AI Bot 🤖",
                message: botReply,
                time: new Date()
            };

            await messagesCollection.insertOne(botMessage);
            io.emit('message', botMessage);

        }, 800);
    });
});