require("dotenv").config();
const mongoose = require("mongoose");

async function testDB() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB Connected Successfully!");
        console.log("Database:", mongoose.connection.name);

        await mongoose.disconnect();
    } catch (error) {
        console.log("Connection Failed:", error.message);
    }
}

testDB();