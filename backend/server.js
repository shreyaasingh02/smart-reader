const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();
console.log("JWT SECRET EXISTS:", !!process.env.JWT_SECRET);
const express = require("express");
const mongoose = require("mongoose");
const supabase = require("./supabase");
const bookRoutes = require("./routes/bookRoutes");
const Book = require("./models/Book")
const authRoutes = require("./routes/auth")
const activityRoutes = require("./routes/activityRoutes")

const app = express(); // now app contains our backend application. express() creates are express application.

const cors = require("cors");

const allowedOrigins = [
  "https://smart-reader-front.onrender.com",
  "http://localhost:5173"
];

app.use(cors({
  origin: allowedOrigins,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json()); // this tells express that if frontend(react) send JSON data understand it
app.use("/api/books", bookRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/activity", activityRoutes);

// Friendly JSON errors (e.g. wrong file type, file too large)
app.use((err, req, res, next) => {
    console.log("Request error:", err.message);
    res.status(err.status || 400).json({ message: err.message || "Request failed" });
});


mongoose.connect(process.env.MONGO_URI)
    .then(() => { 
        console.log("mongoDb connected successfully") 
    })
    .catch((error) => { 
        console.log("MongoDb didnt get connected", error) 
    });


async function testSupabase() {
    const {data, error} = await supabase.storage.listBuckets();

    if(error) {
        console.log("Error", error.message);
        return;
    }

    console.log("Supabase connected successfully!")
    console.log("Buckets", data);
}
testSupabase();
app.get("/", (req, res) => {
    res.send("Smart reader backend is working")
})

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});