document.addEventListener("DOMContentLoaded", async () => {
    const campaignsContainer = document.getElementById("campaignsContainer");

    try {
        const response = await fetch("/api/get-campaigns");
        const campaigns = await response.json();

        if (campaigns.length === 0) {
            campaignsContainer.innerHTML = "<p>No campaigns found.</p>";
            return;
        }

        campaigns.forEach(campaign => {
            const campaignCard = document.createElement("div");
            campaignCard.classList.add("campaign-card");

            let imageHtml = campaign.images.length > 0 
                ? `<img src="${campaign.images[0]}" alt="Campaign Image">` 
                : "";

            let progress = (campaign.amountCompleted / campaign.charityAmount) * 100;
            if (progress > 100) progress = 100;

            campaignCard.innerHTML = `
                ${imageHtml}
                <h2>${campaign.charityName}</h2>
                <p><strong>Created By:</strong> ${campaign.charityMemberUsername}</p>
                <p><strong>Target Amount:</strong> ₹${campaign.charityAmount}</p>
                <p><strong>Raised:</strong> ₹${campaign.amountCompleted}</p>
                <div class="progress-bar">
                    <div class="progress" style="width: ${progress}%">${progress.toFixed(1)}%</div>
                </div>
            `;

            console.log("Campaign ID:", campaign._id); 
            campaignCard.addEventListener("click", () => {
                window.location.href = `charity-detail.html?id=${campaign._id}`;
            });

            campaignsContainer.appendChild(campaignCard);
        });
    } catch (error) {
        console.error("Error loading campaigns:", error);
        campaignsContainer.innerHTML = "<p>Error loading campaigns.</p>";
    }
});



function goBack() {
    window.history.back();
}