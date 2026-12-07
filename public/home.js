document.addEventListener("DOMContentLoaded", () => {
    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.addEventListener("click", () => {
            fetch("/logout", { method: "GET" })
                .then(response => {
                    if (response.ok) {
                        alert("Logged out successfully.");
                        window.location.href = "login.html"; 
                    } else {
                        alert("Error logging out.");
                    }
                })
                .catch(error => console.error("Logout Error:", error));
        });
    }
});


function goBack() {
    window.history.back();
}
