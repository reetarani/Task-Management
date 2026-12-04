process.env.JWT_SECRET = "test-jwt-secret";
const mongoose = require("mongoose");
const os = require("os");
const { MongoMemoryServer } = require("mongodb-memory-server");

let mongoServer;

jest.setTimeout(30000);

beforeAll(async () => {
    console.log("Starting temporary MongoDB...");

    mongoServer = await MongoMemoryServer.create();

    const mongoUri = mongoServer.getUri();

    await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 10000,
        runtimeAdapters: {
            os: os
        }
    });

    console.log("Test MongoDB connected successfully");
});

afterAll(async () => {
    try {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    } finally {
        if (mongoServer) {
            await mongoServer.stop();
        }
    }
});
