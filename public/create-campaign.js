document.addEventListener("DOMContentLoaded", async () => {
    const categorySelection = document.getElementById("categorySelection");
    const campaignFormContainer = document.getElementById("campaignFormContainer");
    const campaignForm = document.getElementById("campaignForm");
    const message = document.getElementById("message");
    const categoryButtons = document.querySelectorAll(".category-btn");
    const categoryInput = document.getElementById("category");
    const selectedCategoryTitle = document.getElementById("selectedCategoryTitle");

    const response = await fetch("/api/check-auth");
    const authData = await response.json();

    if (!authData.isAuthenticated) {
        alert("You must be logged in to create a campaign.");
        window.location.href = "login.html"; 
        return;
    }

    if (authData.role !== "charity_member") {
        alert("Only charity members can create campaigns.");
        window.location.href = "home.html"; 
        return;
    }    categoryButtons.forEach(button => {
        button.addEventListener("click", () => {
            categoryButtons.forEach(btn => btn.classList.remove("selected")); 
            button.classList.add("selected");

            categoryInput.value = button.dataset.category; 
            selectedCategoryTitle.textContent = `Creating Campaign for: ${button.textContent}`;
            categorySelection.style.display = "none"; 
            campaignFormContainer.style.display = "block";
        });
    });

     campaignForm.addEventListener("submit", async function (event) {
        event.preventDefault();
    
        const formData = new FormData();
        formData.append("category", categoryInput.value);
        formData.append("charityName", document.getElementById("charityName").value);
        formData.append("charityAmount", parseFloat(document.getElementById("charityAmount").value)); // Ensure number
        formData.append("story", document.getElementById("story").value);
    
        for (let i = 1; i <= 5; i++) {
            const imageInput = document.getElementById(`image${i}`);
            if (imageInput.files.length > 0) {
                formData.append("images", imageInput.files[0]);
            }
        }
    
        try {
            const response = await fetch("/create-campaign", {
                method: "POST",
                body: formData,
            });
    
            const result = await response.json();
            if (response.ok) {
                alert("✅ Campaign created successfully!");
                window.location.href = "home.html"; 
            } else {
                alert(`❌ Error: ${result.message}`);
            }
        } catch (error) {
            console.error("❌ Error:", error);
            alert("❌ An unexpected error occurred.");
        }
    });
});    

function goBack() {
    window.history.back();
}