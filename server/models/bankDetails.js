const mongoose = require("mongoose");

const bankDetailsSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    accountHolder: { type: String, required: true },
    bankAccount: { type: String, required: true, unique: true },
    ifsc: { type: String, required: true },
    bankName: { type: String, required: true },
});

module.exports = mongoose.model("BankDetails", bankDetailsSchema);
