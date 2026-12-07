const mongoose = require("mongoose");

const campaignSchema = new mongoose.Schema({
    charityName: { type: String, required: true },
    charityAmount: { type: Number, required: true },
    story: { type: String, required: true },
    category: { type: String, required: true },
    images: [{ type: String }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amountCompleted: { type: Number, default: 0 }, 
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Campaign", campaignSchema);
