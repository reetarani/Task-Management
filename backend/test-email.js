require("dotenv").config();

const { verifyEmailConnection } = require("./utils/emailService");

const testConnection = async () => {
  const isConnected = await verifyEmailConnection();

  if (isConnected) {
    console.log("TaskFlow email service is ready!");
  } else {
    console.log("Please check your Gmail SMTP configuration.");
  }

  process.exit(isConnected ? 0 : 1);
};

testConnection();