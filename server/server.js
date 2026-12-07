const express = require("express");
const bodyParser = require("body-parser");
const mongoose = require("mongoose");
const multer = require("multer");

const path = require("path");
const session = require("express-session");
const MongoStore = require("connect-mongo");  
const Review = require("./models/review"); 

const User = require('./models/user'); 
const Campaign = require("./models/campaign");

const Razorpay = require("razorpay");

const router = express.Router();
const app = express();
const PORT = process.env.PORT || 3000; //
const Donation = require("./models/donation");
const BankDetails = require("./models/bankDetails");
const cors = require("cors");
app.use(cors());
// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

function isAuthenticated(req, res, next) {
    if (req.session.user) {
        return next(); 
    }
    res.redirect('/login.html'); 
}


app.use(
    session({
        secret: "your-secret-key", 
        resave: false,
        saveUninitialized: false,
        store: MongoStore.create({
            mongoUrl: "mongodb://127.0.0.1:27017/virtual_startup",
            collectionName: "sessions",  
        }),
        cookie: { secure: false, httpOnly: true, maxAge: 24 * 60 * 60 * 1000 } // 24-hour session
    })
);

app.use(express.static(path.join(__dirname, "..", "public"))); 
app.use("/uploads", express.static("uploads"));

// Connect to MongoDB
mongoose
  .connect("mongodb://127.0.0.1:27017/virtual_startup")
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.error("❌ Database connection error:", err));


const storage = multer.diskStorage({
    destination: "./uploads/",
    filename: (req, file, cb) => {
        cb(null, file.fieldname + "-" + Date.now() + path.extname(file.originalname));
    },
});

const upload = multer({ storage });




const razorpay = new Razorpay({
    key_id: "rzp_live_zWGkMsnbOyIT0L",  
    key_secret: "Di2Vqu5dz5kRvmc76wnH6m1B" // 
});



function isValidObjectId(id) {
    return mongoose.Types.ObjectId.isValid(id);
}

app.get("/api/get-logged-in-user", async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({ message: "User not logged in" });
        }

        const user = await User.findById(req.session.user._id).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json({ userId: user._id, name: user.name, email: user.email, role: user.role });
    } catch (error) {
        console.error("❌ Error fetching user:", error);
        res.status(500).json({ message: "Error fetching user" });
    }
});

app.get("/api/get-user-campaigns", async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({ message: "User not logged in" });
        }

        const userId = req.session.user._id;
        const campaigns = await Campaign.find({ createdBy: userId });

        if (!campaigns.length) {
            return res.status(404).json({ message: "No campaigns found for this user" });
        }

        res.json(campaigns);
    } catch (error) {
        console.error("❌ Error fetching user campaigns:", error);
        res.status(500).json({ message: "Error fetching campaigns" });
    }
});

app.get("/api/get-charity-bank-details/:campaignId", async (req, res) => {
    try {
        if (!isValidObjectId(req.params.campaignId)) {
            return res.status(400).json({ message: "Invalid campaign ID format" });
        }

        const campaign = await Campaign.findById(req.params.campaignId).populate("createdBy");
        if (!campaign) return res.status(404).json({ message: "Campaign not found" });

        const bankDetails = await BankDetails.findOne({ userId: campaign.createdBy._id });
        if (!bankDetails) return res.status(404).json({ message: "Bank details not found" });

        res.json(bankDetails);
    } catch (error) {
        console.error("❌ Error fetching bank details:", error);
        res.status(500).json({ message: "Error fetching bank details" });
    }
});

// Create Razorpay Order
app.post("/create-order", async (req, res) => {
    try {
        const { amount, campaignId } = req.body;

        if (!amount || isNaN(amount) || amount <= 0) {
            return res.status(400).json({ message: "Invalid donation amount" });
        }
        if (!isValidObjectId(campaignId)) {
            return res.status(400).json({ message: "Invalid campaign ID format" });
        }

        const campaignExists = await Campaign.findById(campaignId);
        if (!campaignExists) {
            return res.status(404).json({ message: "Campaign not found" });
        }

        const options = {
            amount: Math.round(amount),
            currency: "INR",
            payment_capture: 1,
        };

        const order = await razorpay.orders.create(options);
        res.json({ order, campaignId });
    } catch (error) {
        console.error("❌ Error creating Razorpay order:", error);
        res.status(500).json({ message: "Error creating order" });
    }
});

app.post("/save-donation", async (req, res) => {
    try {
        const { donorName, email, amount, paymentId, orderId, campaignId, anonymous, message } = req.body;

        if (!isValidObjectId(campaignId)) {
            return res.status(400).json({ message: "Invalid campaign ID format" });
        }

        const campaignExists = await Campaign.findById(campaignId);
        if (!campaignExists) {
            return res.status(404).json({ message: "Campaign not found" });
        }

        const paymentDetails = await razorpay.payments.fetch(paymentId);
        if (paymentDetails.status !== "captured") {
            return res.status(400).json({ message: "Payment verification failed" });
        }

        const newDonation = new Donation({
            donorName,
            email,
            amount,
            paymentId,
            orderId,
            campaignId,
            anonymous,
            message,
            status: "Success",
        });

        await newDonation.save();
        await Campaign.findByIdAndUpdate(campaignId, { $inc: { amountCompleted: amount / 100 } });

        res.status(200).json({ message: "Donation recorded successfully" });
    } catch (error) {
        console.error("❌ Error saving donation:", error);
        res.status(500).json({ message: "Error saving donation" });
    }
});

app.get("/api/get-donor-donations", async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({ message: "User not logged in" });
        }

        const donations = await Donation.find({ email: req.session.user.email }).populate("campaignId", "charityName");

        if (donations.length === 0) {
            return res.status(404).json({ message: "No donations found" });
        }

        res.json(donations);
    } catch (error) {
        console.error("❌ Error fetching donor donations:", error);
        res.status(500).json({ message: "Error fetching donations" });
    }
});


app.get("/api/get-charity-donations", async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({ message: "User not logged in" });
        }

        const campaigns = await Campaign.find({ createdBy: req.session.user._id });
        const campaignIds = campaigns.map(campaign => campaign._id);
        const donations = await Donation.find({ campaignId: { $in: campaignIds } });

        res.json({ campaigns, donations });
    } catch (error) {
        console.error("❌ Error fetching charity member data:", error);
        res.status(500).json({ message: "Error fetching data" });
    }
});










app.post("/register", async (req, res) => {
    const { name, email, password, role } = req.body;

    try {
        const newUser = new User({ name, email, password, role });
        await newUser.save();
        res.status(200).send("User registered successfully!");
    } catch (err) {
        res.status(500).send("Error registering user.");
    }
});

// Login 
app.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // Successful login
        req.session.user = user;
        res.status(200).json({ message: 'Login successful' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Error destroying session:', err);
            return res.status(500).send('Error logging out.');
        }
        res.redirect('/login.html');
    });
});



app.get('/api/check-auth', (req, res) => {
    if (req.session.user) {
        return res.json({ isAuthenticated: true, role: req.session.user.role });
    }
    res.json({ isAuthenticated: false });
});


app.post("/create-campaign", upload.array("images", 5), async (req, res) => {
    try {
        const { category, charityName, charityAmount, story } = req.body;

        if (!charityName || !charityAmount || !story) {
            return res.status(400).json({ message: "All fields are required." });
        }

        if (!req.session.user) {
            return res.status(401).json({ message: "Unauthorized. Please log in." });
        }

        const images = req.files ? req.files.map(file => `/uploads/${file.filename}`) : [];

        const newCampaign = new Campaign({
            category,
            charityName,
            charityAmount,
            story,
            images,
            createdBy: req.session.user._id
        });

        await newCampaign.save();
        res.status(201).json({ message: "Campaign created successfully!" });

    } catch (error) {
        console.error("❌ Error creating campaign:", error);
        res.status(500).json({ message: "Error creating campaign" });
    }
});





app.get("/api/get-campaigns", async (req, res) => {
    try {
        const campaigns = await Campaign.find().populate("createdBy", "name"); 
        const formattedCampaigns = campaigns.map(campaign => ({
            _id: campaign._id.toString(), 
            charityName: campaign.charityName,
            charityAmount: campaign.charityAmount,
            story: campaign.story,
            images: campaign.images,
            charityMemberUsername: campaign.createdBy.name,
            amountCompleted: campaign.amountCompleted || 0
        }));

        res.json(formattedCampaigns);
    } catch (error) {
        console.error("Error fetching campaigns:", error);
        res.status(500).json({ message: "Error fetching campaigns" });
    }
});




app.get("/api/get-campaign/:id", async (req, res) => {
    try {
        const campaign = await Campaign.findById(req.params.id).populate("createdBy", "name");

        if (!campaign) {
            return res.status(404).json({ message: "Campaign not found" });
        }

        res.json({
            charityName: campaign.charityName,
            charityAmount: campaign.charityAmount,
            story: campaign.story,
            images: campaign.images,
            charityMemberUsername: campaign.createdBy.name,
            amountCompleted: campaign.amountCompleted || 0
        });
    } catch (error) {
        console.error("Error fetching campaign:", error);
        res.status(500).json({ message: "Error fetching campaign" });
    }
});




app.get("/api/get-featured-campaigns", async (req, res) => {
    try {
        const campaigns = await Campaign.find().populate("createdBy", "name").limit(3);
        const formattedCampaigns = campaigns.map(campaign => ({
            _id: campaign._id.toString(),
            charityName: campaign.charityName,
            charityAmount: campaign.charityAmount,
            story: campaign.story,
            images: campaign.images,
            charityMemberUsername: campaign.createdBy.name,
            amountCompleted: campaign.amountCompleted || 0
        }));

        res.json(formattedCampaigns);
    } catch (error) {
        console.error("Error fetching featured campaigns:", error);
        res.status(500).json({ message: "Error fetching campaigns" });
    }
});



app.post("/api/add-review", async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({ message: "User not logged in" });
        }

        const { campaignId, message } = req.body;
        if (!isValidObjectId(campaignId) || !message) {
            return res.status(400).json({ message: "Invalid input data" });
        }

        const userId = req.session.user._id;
        const donorName = req.session.user.name; 

        const newReview = new Review({ campaignId, userId, donorName, message });
        await newReview.save();

        res.status(201).json({ message: "Review added successfully!" });
    } catch (error) {
        console.error("❌ Error adding review:", error);
        res.status(500).json({ message: "Error adding review" });
    }
});

app.get("/api/get-reviews/:campaignId", async (req, res) => {
    try {
        const { campaignId } = req.params;
        if (!isValidObjectId(campaignId)) {
            return res.status(400).json({ message: "Invalid campaign ID format" });
        }

        const reviews = await Review.find({ campaignId }).sort({ date: -1 }); // Latest reviews first
        res.json(reviews);
    } catch (error) {
        console.error("❌ Error fetching reviews:", error);
        res.status(500).json({ message: "Error fetching reviews" });
    }
});

app.delete("/api/delete-review/:reviewId", async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== "admin") {
            return res.status(403).json({ message: "Unauthorized action" });
        }

        const { reviewId } = req.params;
        if (!isValidObjectId(reviewId)) {
            return res.status(400).json({ message: "Invalid review ID format" });
        }

        await Review.findByIdAndDelete(reviewId);
        res.json({ message: "Review deleted successfully" });
    } catch (error) {
        console.error("❌ Error deleting review:", error);
        res.status(500).json({ message: "Error deleting review" });
    }
});



app.post("/create-order", async (req, res) => {
    try {
        const { amount } = req.body;

        if (!amount || amount <= 0) {
            return res.status(400).json({ message: "Invalid donation amount" });
        }

        const options = {
            amount: amount * 1.00, 
            currency: "INR",
            payment_capture: 1,
            method: {
                upi: true,
            },
            upi: {
                flow: "intent", 
                vpa: "success@razorpay", 
            },
        };

        const order = await razorpay.orders.create(options);
        console.log("Created Razorpay Order:", order);
        res.json(order);
    } catch (error) {
        console.error("Error creating Razorpay order:", error);
        res.status(500).json({ message: "Error creating order", error });
    }
});

app.post("/save-donation", async (req, res) => {
    try {
        const { donorName, email, amount, paymentId, orderId, anonymous, message } = req.body;

        const paymentDetails = await razorpay.payments.fetch(paymentId);
        console.log("Payment Verification:", paymentDetails);

        if (paymentDetails.status !== "captured") {
            return res.status(400).json({ message: "Payment verification failed. Payment not captured." });
        }

        const newDonation = new Donation({
            donorName,
            email,
            amount,
            paymentId,
            orderId,
            status: "Success",
            anonymous,
            message,
        });

        await newDonation.save();
        res.status(200).send("Donation saved successfully");
    } catch (error) {
        console.error("Error saving donation:", error);
        res.status(500).send("Error saving donation");
    }
});






app.post("/api/save-bank-details", async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({ message: "Unauthorized. Please log in." });
        }

        const { accountHolder, bankAccount, ifsc, bankName } = req.body;

        const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
        if (!ifscRegex.test(ifsc)) {
            return res.status(400).json({ message: "Invalid IFSC Code" });
        }

        const accountRegex = /^\d{6,18}$/;
        if (!accountRegex.test(bankAccount)) {
            return res.status(400).json({ message: "Invalid Bank Account Number" });
        }

        const existingBankDetails = await BankDetails.findOne({ userId: req.session.user._id });
        if (existingBankDetails) {
            return res.status(400).json({ message: "Bank details already exist for this user." });
        }

        const newBankDetails = new BankDetails({
            userId: req.session.user._id,
            accountHolder,
            bankAccount,
            ifsc,
            bankName,
        });

        await newBankDetails.save();
        res.status(200).json({ message: "Bank details saved successfully!" });
    } catch (error) {
        console.error("Error saving bank details:", error);
        res.status(500).json({ message: "Error saving bank details" });
    }
});
app.get("/api/get-charity-bank-details/:campaignId", async (req, res) => {
    try {
        const campaign = await Campaign.findById(req.params.campaignId).populate("createdBy");
        if (!campaign) {
            return res.status(404).json({ message: "Campaign not found" });
        }

        const bankDetails = await BankDetails.findOne({ userId: campaign.createdBy._id });
        if (!bankDetails) {
            return res.status(404).json({ message: "Bank details not found for this Charity Member" });
        }

        res.json({
            accountHolder: bankDetails.accountHolder,
            bankAccount: bankDetails.bankAccount,
            ifsc: bankDetails.ifsc,
            bankName: bankDetails.bankName
        });
    } catch (error) {
        console.error("Error fetching bank details:", error);
        res.status(500).json({ message: "Error fetching bank details" });
    }
});




app.use(router);

// Start Server

app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));

