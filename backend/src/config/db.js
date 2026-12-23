const mongoose = require('mongoose');
const dns = require('node:dns');

async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || mongoUri.includes('<username>') || mongoUri.includes('<password>')) {
    throw new Error(
      'MONGO_URI is missing or still contains placeholders. Please set a valid MongoDB Atlas (or local MongoDB) URI in backend/.env'
    );
  }

  if (process.env.MONGO_DNS_SERVERS) {
    const dnsServers = process.env.MONGO_DNS_SERVERS.split(',').map((server) => server.trim()).filter(Boolean);
    if (dnsServers.length === 0) {
      throw new Error('MONGO_DNS_SERVERS must contain at least one DNS server address.');
    }
    dns.setServers(dnsServers);
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10,
  });

  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

module.exports = connectDB;
