document.addEventListener("DOMContentLoaded", async function () {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        let campaignId = urlParams.get("campaignId");

if (!campaignId || !/^[a-fA-F0-9]{24}$/.test(campaignId)) {
            console.log("📌 Fetching valid campaign ID from API...");
            const response = await fetch("/api/get-user-campaigns");
            if (!response.ok) throw new Error("No valid campaign found.");
            const campaigns = await response.json();
            if (campaigns.length === 0) {
                alert("No valid campaigns available for donations.");
                return;
            }
            campaignId = campaigns[0]._id; 
        }

        console.log(" Using campaign ID:", campaignId);
        document.getElementById("campaignId").value = campaignId;

        document.getElementById("donationForm").addEventListener("submit", async function (event) {
            event.preventDefault();

            const donorName = document.getElementById("donorName").value;
            const email = document.getElementById("email").value;
            let amount = document.getElementById("amount").value;
            const anonymous = document.getElementById("anonymous").checked;

            amount = parseFloat(amount);
            if (isNaN(amount) || amount <= 0) {
                alert("Please enter a valid donation amount.");
                return;
            }

            const amountInPaise = Math.round(amount * 100); 

            console.log("📌 Creating order for:", { amount: amountInPaise, campaignId });

            const response = await fetch("/create-order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ amount: amountInPaise, campaignId }),
            });

            const data = await response.json();
            if (!data.order) {
                console.error("❌ Order creation failed:", data);
                alert("Error creating order. Please try again.");
                return;
            }

            console.log("✅ Order created successfully:", data.order);

            const options = {
                key: "rzp_live_zWGkMsnbOyIT0L",
                amount: amountInPaise,
                currency: "INR",
                name: "Charity Donation",
                description: `Donation of ₹${amount}`,
                order_id: data.order.id,
                handler: async function (response) {
                    console.log("✅ Payment successful, saving donation...");
                    await fetch("/save-donation", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            donorName,
                            email,
                            amount: amountInPaise,
                            paymentId: response.razorpay_payment_id,
                            orderId: response.razorpay_order_id,
                            campaignId,
                            anonymous
                        }),
                    });

                    window.location.href = `donor-info.html?paymentId=${response.razorpay_payment_id}`;
                },
                prefill: { name: donorName, email: email },
                theme: { color: "#F37254" },
            };

            console.log("📌 Initializing Razorpay checkout...");
            const rzp = new Razorpay(options);
            rzp.open();
        });
    } catch (error) {
        console.error("❌ Error initializing donation:", error);
        alert("Error initializing donation. Please try again.");
    }
});


function goBack() {
    window.history.back();
}