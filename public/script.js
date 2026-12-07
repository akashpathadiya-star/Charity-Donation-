document.getElementById("registrationForm")?.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const role = document.getElementById("role").value; // Get selected role

    try {
        const response = await fetch("/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ name, email, password, role }),
        });

        if (response.ok) {
            alert("Registration successful!");
            window.location.href = "index.html"; 
        } else {
            alert("Error registering user.");
        }
    } catch (error) {
        console.error("Error:", error);
        alert("An error occurred during registration.");
    }
});

function togglePassword() {
    const passwordField = document.getElementById("password");
    const toggleIcon = document.querySelector(".toggle-password");

    if (passwordField.type === "password") {
        passwordField.type = "text";
        toggleIcon.textContent = "🙈";
    } else {
        passwordField.type = "password";
        toggleIcon.textContent = "👁"; 
    }
}

document.getElementById("loginForm").addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const response = await fetch("/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
    });

    const result = await response.json();
        const messageDiv = document.getElementById("message");

    if (response.ok) {
        localStorage.setItem("isLoggedIn", "true"); 
        alert(result.message);
        window.location.href = "index.html"; // Redirect to home page
    } else {
        alert(result.message);
    }
});



document.getElementById("logoutButton").addEventListener("click", () => {
    localStorage.removeItem("isLoggedIn"); 
    alert("You have been logged out.");
    window.location.href = "login.html"; // Redirect to login page
});
function goBack() {
    window.history.back();
}