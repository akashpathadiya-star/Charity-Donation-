document.getElementById("bankDetailsForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const accountHolder = document.getElementById("accountHolder").value;
    const bankAccount = document.getElementById("bankAccount").value;
    const ifsc = document.getElementById("ifsc").value;
    const bankName = document.getElementById("bankName").value;

    try {
        const response = await fetch("/api/save-bank-details", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ accountHolder, bankAccount, ifsc, bankName }),
        });

        if (response.ok) {
            alert("Bank details saved successfully!");
            window.location.href = "home.html"; 
        } else {
            alert("Error saving bank details. Please try again.");
        }
    } catch (error) {
        console.error("Error:", error);
        alert("An error occurred. Please try again.");
    }
});



function goBack() {
    window.history.back();
}