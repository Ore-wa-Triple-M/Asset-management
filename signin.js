// ============================================================
//  signin.js — handles Sign In, Sign Up, session guard, toast
// ============================================================


// ── Toast Notification ───────────────────────────────────────
function showToast(message, type = "error") {
    const existing = document.getElementById('toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'toast';
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 30px;
        left: 50%;
        transform: translateX(-50%);
        background-color: ${type === "success" ? "hsl(158, 70%, 35%)" : "hsl(0, 70%, 45%)"};
        color: #fff;
        padding: 12px 24px;
        border-radius: 8px;
        font-size: 15px;
        font-family: 'Franklin Gothic Medium', 'Arial Narrow', Arial, sans-serif;
        box-shadow: 0 4px 15px rgba(0,0,0,0.3);
        z-index: 9999;
        opacity: 0;
        transition: opacity 0.3s ease;
        max-width: 90%;
        text-align: center;
    `;
    document.body.appendChild(toast);
    requestAnimationFrame(() => { toast.style.opacity = '1'; });
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}


// ── Toggle Password Visibility ───────────────────────────────
function togglePassword(id) {
    const input = document.getElementById(id);
    if (input) input.type = input.type === "password" ? "text" : "password";
}


// ── Phone Input (signup page only) ───────────────────────────
// FIX: Only runs if #telInput actually exists on this page.
// Previously this ran on EVERY page, crashing on signin.html
// because #telInput doesn't exist there, which killed the
// entire script and broke both handleSignIn and handleSignUp.
let iti = null;

window.addEventListener('DOMContentLoaded', () => {
    const phoneEl = document.getElementById('telInput');
    if (phoneEl && window.intlTelInput) {
        iti = window.intlTelInput(phoneEl, {
            utilsScript: "https://cdn.jsdelivr.net/npm/intl-tel-input@23.0.10/build/js/utils.js",
            initialCountry: "KE",
            geoIpLookup: callback => {
                fetch("https://ipapi.co/json")
                    .then(res => res.json())
                    .then(data => callback(data.country_code))
                    .catch(() => callback("KE"));
            }
        });
    }
});


// ── Sign In ───────────────────────────────────────────────────
async function handleSignIn(event) {
    event.preventDefault();

    const username = document.getElementById('loginUser').value.trim();
    const password = document.getElementById('loginPass').value;

    if (!username || !password) {
        showToast("Please fill in both fields.");
        return;
    }

    try {
        // Look up user by username only first, then check password
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('username', username)
            .maybeSingle();   // FIX: was .maybesingle() — wrong casing crashed this

        if (error) {
            showToast("Something went wrong. Please try again.");
            return;
        }

        // FIX: Check user exists AND password matches separately
        // so we can give a clear message either way
        if (!data) {
            showToast("No account found with that username.");
            return;
        }

        if (data.password_hash !== password) {
            showToast("Incorrect password.");
            return;
        }

        // Save session info to localStorage so index.html can guard it
        localStorage.setItem('av_user', JSON.stringify({
            id:       data.id,
            username: data.username,
            name:     data.full_name
        }));

        showToast(`Welcome back, ${data.full_name || username}!`, "success");
        setTimeout(() => { window.location.href = 'index.html'; }, 700);

    } catch (err) {
        console.error("Sign-in error:", err);
        showToast("Something went wrong. Please try again.");
    }
}


// ── Sign Up ───────────────────────────────────────────────────
async function handleSignUp(event) {
    event.preventDefault();

    const fullName    = document.getElementById('nameInput').value.trim();
    const username    = document.getElementById('usernameInput').value.trim();
    const email       = document.getElementById('emailInput').value.trim();
    const password    = document.getElementById('passwordInput').value;
    const confirmPass = document.getElementById('confirmPasswordInput').value;

    // FIX: iti.getNumber() was called at top-level before iti was ready.
    // Now called only when the function actually runs and iti is confirmed.
    const phone = (iti && iti.getNumber()) 
        ? iti.getNumber() 
        : document.getElementById('telInput').value.trim();

    // Validate all fields before touching the DB
    if (!fullName || !username || !email || !phone || !password) {
        showToast("Please fill in all fields.");
        return;
    }

    if (password !== confirmPass) {
        showToast("Passwords do not match!");
        return;
    }

    try {
        // Check if username is already taken
        // FIX: was .maybesingle() — wrong casing caused a runtime crash
        const { data: existing, error: checkError } = await supabase
            .from('users')
            .select('username')
            .eq('username', username)
            .maybeSingle();

        if (checkError) {
            showToast("Could not verify username. Try again.");
            return;
        }

        if (existing) {
            showToast("That username is already taken. Please choose another.");
            return;
        }

        // Insert new user record
        const { error: insertError } = await supabase
            .from('users')
            .insert([{
                full_name:     fullName,
                username:      username,
                email:         email,
                phone:         phone,
                password_hash: password
            }]);

        if (insertError) {
            showToast("Error creating account: " + insertError.message);
            return;
        }

        showToast("Account created! Redirecting to sign in...", "success");
        setTimeout(() => { window.location.href = 'signin.html'; }, 700);

    } catch (err) {
        console.error("Sign-up error:", err);
        showToast("Something went wrong. Please try again.");
    }
}


// ── Sign Out ──────────────────────────────────────────────────
function handleSignOut() {
    localStorage.removeItem('av_user');
    window.location.href = 'signin.html';
}