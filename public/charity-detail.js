document.addEventListener("DOMContentLoaded", async () => {
    const slider = document.getElementById("slider");
    const charityName = document.getElementById("charityName");
    const charityAmount = document.getElementById("charityAmount");
    const charityMemberUsername = document.getElementById("charityMemberUsername");
    const charityStory = document.getElementById("charityStory");
    const amountCompleted = document.getElementById("amountCompleted");
    const progressBar = document.getElementById("progress");
    const donateButton = document.getElementById("donateNow");
    const reviewsContainer = document.getElementById("reviewsContainer");

    const prevButton = document.querySelector(".prev");
    const nextButton = document.querySelector(".next");

    const urlParams = new URLSearchParams(window.location.search);
    const campaignId = urlParams.get("id");

    if (!campaignId || campaignId.length !== 24) {
        document.body.innerHTML = "<h2>Error: No valid campaign selected.</h2>";
        return;
    }

    try {
        const response = await fetch(`/api/get-campaign/${campaignId}`);
        const campaign = await response.json();

        if (!campaign) {
            document.body.innerHTML = "<h2>Campaign not found.</h2>";
            return;
        }

        let imagesHtml = campaign.images
            .map(img => `<img src="${img}" class="slider-image" alt="Campaign Image">`)
            .join("");
        slider.innerHTML = imagesHtml;

        let currentSlide = 0;
        const slides = document.querySelectorAll(".slider-image");
        const totalSlides = slides.length;

        function updateSlidePosition() {
            slider.style.transform = `translateX(-${currentSlide * 100}%)`;
        }

        function nextSlide() {
            if (currentSlide < totalSlides - 1) {
                currentSlide++;
            } else {
                currentSlide = 0; 
            }
            updateSlidePosition();
        }

        function prevSlide() {
            if (currentSlide > 0) {
                currentSlide--;
            } else {
                currentSlide = totalSlides - 1; 
            }
            updateSlidePosition();
        }

        nextButton.addEventListener("click", nextSlide);
        prevButton.addEventListener("click", prevSlide);

        setInterval(nextSlide, 3000);

        charityName.textContent = campaign.charityName;
        charityAmount.textContent = `₹${campaign.charityAmount}`;
        charityMemberUsername.textContent = campaign.charityMemberUsername;
        charityStory.textContent = campaign.story;
        amountCompleted.textContent = `₹${campaign.amountCompleted}`;

        let progress = (campaign.amountCompleted / campaign.charityAmount) * 100;
        progressBar.style.width = `${progress > 100 ? 100 : progress}%`;

        donateButton.addEventListener("click", () => {
            window.location.href = `donate.html?campaignId=${campaignId}`;
        });

        const reviewsResponse = await fetch(`/api/get-reviews/${campaignId}`);
        const reviews = await reviewsResponse.json();
        if (reviews.length > 0) {
            reviewsContainer.innerHTML = reviews
                .map(
                    review => `
                <div class="review">
                    <strong>${review.donorName}</strong>
                    <p>${review.message}</p>
                </div>`
                )
                .join("");
        }
    


        submitMessageButton.addEventListener("click", async () => {
            const message = donorMessageInput.value.trim();
            if (!message) return alert("Please enter a message.");

            const authResponse = await fetch('/api/check-auth');
            const authData = await authResponse.json();
            if (!authData.isAuthenticated) {
                alert("You need to be logged in to submit a message.");
                return;
            }

            await fetch(`/api/add-review`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ campaignId, donorName: authData.username, message })
            });

            donorMessageInput.value = "";
            location.reload();
        });

    } catch (error) {
        console.error("❌ Error loading campaign:", error);
        charityContainer.innerHTML = "<p>Error loading campaign.</p>";
    }
});








document.addEventListener("DOMContentLoaded", async () => {
    const reviewsContainer = document.getElementById("reviewsContainer");
    const submitReviewButton = document.getElementById("submitReview");
    const donorMessageInput = document.getElementById("donorMessage");

    const urlParams = new URLSearchParams(window.location.search);
    const campaignId = urlParams.get("id");

    if (!campaignId || campaignId.length !== 24) {
        reviewsContainer.innerHTML = "<p>Error: No valid campaign selected.</p>";
        return;
    }

    try {
        const reviewsResponse = await fetch(`/api/get-reviews/${campaignId}`);
        const reviews = await reviewsResponse.json();

        if (reviews.length > 0) {
            reviewsContainer.innerHTML = reviews.map(review => `
                <div class="review">
                    <strong>${review.donorName}</strong>
                    <p>${review.message}</p>
                    <small>${new Date(review.date).toLocaleDateString()}</small>
                </div>
            `).join("");
        }

        submitReviewButton.addEventListener("click", async () => {
            const message = donorMessageInput.value.trim();

            if (!message) return alert("Please enter a review message.");

            const authResponse = await fetch('/api/check-auth');
            const authData = await authResponse.json();
            if (!authData.isAuthenticated) {
                alert("You need to be logged in to submit a review.");
                return;
            }

            await fetch(`/api/add-review`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ campaignId, donorName: authData.username, message })
            });

            donorMessageInput.value = "";
            location.reload();
        });

    } catch (error) {
        console.error("❌ Error loading reviews:", error);
        reviewsContainer.innerHTML = "<p>Error loading reviews.</p>";
    }
});



function goBack() {
    window.history.back();
}