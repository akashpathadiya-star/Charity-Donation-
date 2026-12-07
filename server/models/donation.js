const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema({
    donorName: { type: String, required: true },
    email: { type: String, required: true },
    amount: { type: Number, required: true },
    paymentId: { type: String, required: true }, // Razorpay Payment ID
    orderId: { type: String, required: true }, // Razorpay Order ID
    campaignId: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", required: true }, // ✅ Linking to Campaign
    status: { type: String, enum: ["Pending", "Success", "Failed"], default: "Pending" },
    anonymous: { type: Boolean, default: false },
    message: { type: String, default: "" },
    date: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Donation", donationSchema);
