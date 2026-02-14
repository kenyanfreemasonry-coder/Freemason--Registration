require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const cloudinary = require("cloudinary").v2;
const CryptoJS = require("crypto-js");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json({ limit: "50mb" }));

// Serve static files
app.use(express.static(path.join(__dirname, "public")));

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log(err));

// Cloudinary config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Encryption function
function encrypt(text) {
  return CryptoJS.AES.encrypt(text, process.env.ENCRYPTION_KEY).toString();
}

// MongoDB schema
const Registration = mongoose.model("Registration", new mongoose.Schema({
  firstName: String,
  lastName: String,
  age: Number,
  gender: String,
  county: String,
  subcounty: String,
  postal: String,
  occupation: String,
  frontID: String,
  backID: String,
  paymentProof: String,
  createdAt: { type: Date, default: Date.now }
}));

// Registration endpoint
app.post("/register", async (req, res) => {
  try {
    const data = req.body;

    const frontUpload = await cloudinary.uploader.upload(data.frontID);
    const backUpload = await cloudinary.uploader.upload(data.backID);
    const paymentUpload = await cloudinary.uploader.upload(data.paymentProof);

    const newEntry = new Registration({
      ...data,
      frontID: encrypt(frontUpload.secure_url),
      backID: encrypt(backUpload.secure_url),
      paymentProof: encrypt(paymentUpload.secure_url)
    });

    await newEntry.save();
    res.json({ message: " Registration Submitted Securely" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Submission Failed" });
  }
});

// Start server
app.listen(process.env.PORT, () => console.log(`Server running on port ${process.env.PORT}`));