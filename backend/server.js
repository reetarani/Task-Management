
require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

// Validate environment variables
if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
}

if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not configured");
}

// Start server after MongoDB connection
const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
