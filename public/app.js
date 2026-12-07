document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("registrationForm");

    form.addEventListener("submit", (event) => {
        event.preventDefault(); 

        const name = document.getElementById("name").value;
        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;

        console.log("User Registered:");
        console.log("Name:", name);
        console.log("Email:", email);
        console.log("Password:", password);

        alert("Registration Successful! Redirecting to the homepage...");
        window.location.href = "index.html";
    });
});


document.addEventListener("DOMContentLoaded", async () => {
    const campaignsContainer = document.getElementById("campaignsContainer");

    try {
        const response = await fetch("/api/get-featured-campaigns");
        const campaigns = await response.json();

        if (campaigns.length === 0) {
            campaignsContainer.innerHTML = "<p>No featured campaigns available.</p>";
            return;
        }

        campaigns.forEach(campaign => {
            const campaignCard = document.createElement("div");
            campaignCard.classList.add("campaign-card");

            let imageHtml = campaign.images.length > 0 
                ? `<img src="${campaign.images[0]}" alt="Campaign Image">` 
                : "";

            campaignCard.innerHTML = `
                ${imageHtml}
                <h3>${campaign.charityName}</h3>
                <p><strong>Target:</strong> $${campaign.charityAmount}</p>
                <p><strong>Raised:</strong> $${campaign.amountCompleted}</p>
                <p>${campaign.story.substring(0, 100)}...</p>
                <button class="view-details" data-id="${campaign._id}">View Details</button>
            `;

            campaignsContainer.appendChild(campaignCard);
        });

        document.querySelectorAll(".view-details").forEach(button => {
            button.addEventListener("click", event => {
                const campaignId = event.target.getAttribute("data-id");
                window.location.href = `charity-detail.html?id=${campaignId}`;
            });
        });

    } catch (error) {
        console.error("Error loading featured campaigns:", error);
        campaignsContainer.innerHTML = "<p>Error loading campaigns.</p>";
    }
});


function goBack() {
    window.history.back();
}