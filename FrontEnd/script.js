
const loginCard = document.getElementById('login-card');
const signupCard = document.getElementById('signup-card');
const dashboard = document.getElementById('dashboard');
const showSignupLink = document.getElementById('show-signup');
const showLoginLink = document.getElementById('show-login');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const logoutBtn = document.getElementById('logout-btn');
const notification = document.getElementById('notification');
const userName = document.getElementById('user-name');
const userRole = document.getElementById('user-role');
const userAvatar = document.getElementById('user-avatar');


const CONFIG = {
    API_BASE: 'http://localhost:3000/api',
    TOKEN_KEY: 'auth_token',
    NOTIFICATION_DURATION: 3000,
    PASSWORD_MIN_LENGTH: 6,
    USERNAME_MIN_LENGTH: 3
};

// Show notification
function showNotification(message, isSuccess) {
    notification.textContent = message;
    notification.className = `notification ${isSuccess ? 'success' : 'error'} show`;
    
    setTimeout(() => {
        notification.classList.remove('show');
    }, CONFIG.NOTIFICATION_DURATION);
}

// Set button loading state
function setButtonLoading(button, isLoading) {
    if (isLoading) {
        button.disabled = true;
        button.dataset.originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    } else {
        button.disabled = false;
        button.innerHTML = button.dataset.originalText || button.textContent;
    }
}

// Input validation
function validateSignupForm(username, email, password, confirmPassword) {
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showNotification('Please enter a valid email address', false);
        return false;
    }
    
    // Password strength validation
    if (password.length < CONFIG.PASSWORD_MIN_LENGTH) {
        showNotification(`Password must be at least ${CONFIG.PASSWORD_MIN_LENGTH} characters`, false);
        return false;
    }
    
    // Username validation
    if (username.length < CONFIG.USERNAME_MIN_LENGTH) {
        showNotification(`Username must be at least ${CONFIG.USERNAME_MIN_LENGTH} characters`, false);
        return false;
    }
    
    // Password match validation
    if (password !== confirmPassword) {
        showNotification('Passwords do not match!', false);
        return false;
    }
    
    return true;
}

// Check if token is expired
function isTokenExpired(token) {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload.exp * 1000 < Date.now();
    } catch (e) {
        return true;
    }
}

// Handle API response
async function handleApiResponse(response) {
    const data = await response.json();
    
    if (response.ok) {
        return { success: true, data };
    } else {
        // Handle specific error codes
        switch (response.status) {
            case 400:
                showNotification(data.message || 'Bad request', false);
                break;
            case 401:
                showNotification(data.message || 'Unauthorized access', false);
                break;
            case 500:
                showNotification('Server error. Please try again later.', false);
                break;
            default:
                showNotification(data.message || 'An error occurred', false);
        }
        return { success: false, data };
    }
}


function focusFirstInput(form) {
    const firstInput = form.querySelector('input');
    if (firstInput) {
        firstInput.focus();
    }
}

// Toggle between login and signup forms
showSignupLink.addEventListener('click', (e) => {
    e.preventDefault();
    loginCard.style.display = 'none';
    signupCard.style.display = 'block';
    focusFirstInput(signupCard);
});

showLoginLink.addEventListener('click', (e) => {
    e.preventDefault();
    signupCard.style.display = 'none';
    loginCard.style.display = 'block';
    focusFirstInput(loginCard);
});

// User signup
signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const signupButton = signupForm.querySelector('.btn');
    setButtonLoading(signupButton, true);
    
    const username = document.getElementById('signup-username').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm').value;
    
    if (!validateSignupForm(username, email, password, confirmPassword)) {
        setButtonLoading(signupButton, false);
        return;
    }
    
    try {
        const response = await fetch(`${CONFIG.API_BASE}/signup`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, email, password })
        });
        
        const { success, data } = await handleApiResponse(response);
        
        if (success) {
            showNotification(data.message, true);
            signupForm.reset();
            signupCard.style.display = 'none';
            loginCard.style.display = 'block';
            focusFirstInput(loginCard);
        }
    } catch (error) {
        showNotification('Network error. Please check your connection.', false);
        console.error('Signup error:', error);
    } finally {
        setButtonLoading(signupButton, false);
    }
});

// User login
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const loginButton = loginForm.querySelector('.btn');
    setButtonLoading(loginButton, true);
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const response = await fetch(`${CONFIG.API_BASE}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const { success, data } = await handleApiResponse(response);
        
        if (success) {
            
            localStorage.setItem(CONFIG.TOKEN_KEY, data.token);
            
            
            userName.textContent = data.user.username || data.user.email.split('@')[0];
            userRole.textContent = data.user.role.charAt(0).toUpperCase() + data.user.role.slice(1);
            userAvatar.textContent = (data.user.username?.charAt(0) || data.user.email.charAt(0)).toUpperCase();
            
            
            loginCard.style.display = 'none';
            dashboard.style.display = 'block';
            
            showNotification('Login successful!', true);
        }
    } catch (error) {
        showNotification('Network error. Please check your connection.', false);
        console.error('Login error:', error);
    } finally {
        setButtonLoading(loginButton, false);
    }
});

// Logout functionality
logoutBtn.addEventListener('click', () => {
    
    localStorage.removeItem(CONFIG.TOKEN_KEY);
    
    
    loginForm.reset();
    signupForm.reset();
    
    
    dashboard.style.display = 'none';
    loginCard.style.display = 'block';
    focusFirstInput(loginCard);
    
    showNotification('You have been logged out successfully', true);
});

// Check if user is already logged in
window.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem(CONFIG.TOKEN_KEY);
    
    if (token && !isTokenExpired(token)) {
        
        try {
            const response = await fetch(`${CONFIG.API_BASE}/dashboard`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                // Token is valid, show dashboard
                const data = await response.json();
                userName.textContent = data.user.username || data.user.email.split('@')[0];
                userRole.textContent = data.user.role.charAt(0).toUpperCase() + data.user.role.slice(1);
                userAvatar.textContent = (data.user.username?.charAt(0) || data.user.email.charAt(0)).toUpperCase();
                
                loginCard.style.display = 'none';
                dashboard.style.display = 'block';
            } else {
                
                localStorage.removeItem(CONFIG.TOKEN_KEY);
                loginCard.style.display = 'block';
                dashboard.style.display = 'none';
            }
        } catch (error) {
            console.error('Token verification error:', error);
            localStorage.removeItem(CONFIG.TOKEN_KEY);
            loginCard.style.display = 'block';
            dashboard.style.display = 'none';
        }
    } else {
        
        if (token) {
            localStorage.removeItem(CONFIG.TOKEN_KEY);
        }
        
        loginCard.style.display = 'block';
        signupCard.style.display = 'none';
        dashboard.style.display = 'none';
        focusFirstInput(loginCard);
    }
});

// Keyboard navigation support
document.addEventListener('keydown', (e) => {
    // Escape key to close signup and return to login
    if (e.key === 'Escape' && signupCard.style.display === 'block') {
        signupCard.style.display = 'none';
        loginCard.style.display = 'block';
        focusFirstInput(loginCard);
    }
});