// API Base URL - Update this to your backend URL
const API_BASE_URL = 'http://localhost:3000/api';

document.addEventListener('DOMContentLoaded', function() {
    initializeLoginPage();
    setupEventListeners();
});

function initializeLoginPage() {
    // Check if user is already logged in
    const token = localStorage.getItem('token');
    if (token) {
        // Redirect to home page if already logged in
        window.location.href = 'index.html';
        return;
    }
    
    // Check for remembered email
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
        document.getElementById('email').value = rememberedEmail;
        document.querySelector('input[name="remember"]').checked = true;
    }
}

function setupEventListeners() {
    const form = document.getElementById('loginForm');
    const togglePasswordBtn = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('password');

    // Form submission
    if (form) {
        form.addEventListener('submit', handleLogin);
    }

    // Password visibility toggle
    if (togglePasswordBtn && passwordInput) {
        togglePasswordBtn.addEventListener('click', function() {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            this.innerHTML = type === 'password' ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash"></i>';
        });
    }

    // Forgot password functionality
    const forgotPasswordLink = document.querySelector('.forgot-password');
    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', function(e) {
            e.preventDefault();
            handleForgotPassword();
        });
    }

    // Social login buttons
    document.querySelectorAll('.social-btn').forEach(button => {
        button.addEventListener('click', function() {
            const platform = this.classList.contains('google') ? 'Google' : 'Facebook';
            handleSocialLogin(platform);
        });
    });
}

async function handleLogin(event) {
    event.preventDefault();
    
    const form = event.target;
    const submitBtn = form.querySelector('.login-btn');
    const originalText = submitBtn.innerHTML;

    // Clear previous errors
    clearErrors();

    // Validate form
    if (!validateForm()) {
        return;
    }

    // Show loading state
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In...';
    submitBtn.disabled = true;

    try {
        const formData = {
            email: document.getElementById('email').value,
            password: document.getElementById('password').value
        };

        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (response.ok) {
            // Save token and user data
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            
            // Remember email if "Remember me" is checked
            const rememberMe = document.querySelector('input[name="remember"]').checked;
            if (rememberMe) {
                localStorage.setItem('rememberedEmail', formData.email);
            } else {
                localStorage.removeItem('rememberedEmail');
            }
            
            showSuccess('Login successful! Redirecting...');
            
            // Redirect to home page after success
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        } else {
            throw new Error(data.message || 'Login failed');
        }

    } catch (error) {
        console.error('Login error:', error);
        showError(error.message || 'Login failed. Please check your credentials and try again.');
    } finally {
        // Reset button state
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

function validateForm() {
    let isValid = true;

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    // Email validation
    if (!email) {
        showFieldError('email', 'Email is required');
        isValid = false;
    } else if (!validateEmail(email)) {
        showFieldError('email', 'Please enter a valid email address');
        isValid = false;
    }

    // Password validation
    if (!password) {
        showFieldError('password', 'Password is required');
        isValid = false;
    } else if (password.length < 6) {
        showFieldError('password', 'Password must be at least 6 characters long');
        isValid = false;
    }

    return isValid;
}

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function showFieldError(fieldId, message) {
    const input = document.getElementById(fieldId);
    let errorElement = document.getElementById(`${fieldId}Error`);
    
    if (!errorElement) {
        errorElement = document.createElement('div');
        errorElement.id = `${fieldId}Error`;
        errorElement.className = 'field-error';
        input.parentNode.appendChild(errorElement);
    }
    
    errorElement.textContent = message;
    errorElement.style.display = 'block';
    input.classList.add('error');
}

function hideFieldError(fieldId) {
    const errorElement = document.getElementById(`${fieldId}Error`);
    const input = document.getElementById(fieldId);
    
    if (errorElement) {
        errorElement.style.display = 'none';
    }
    
    if (input) {
        input.classList.remove('error');
    }
}

function clearErrors() {
    // Clear field errors
    const errorElements = document.querySelectorAll('.field-error');
    errorElements.forEach(element => {
        element.style.display = 'none';
    });

    // Clear input error classes
    const errorInputs = document.querySelectorAll('.input-group input.error');
    errorInputs.forEach(input => {
        input.classList.remove('error');
    });

    // Clear general errors
    const generalError = document.querySelector('.error-message');
    if (generalError) {
        generalError.style.display = 'none';
    }
}

function showError(message) {
    let errorDiv = document.querySelector('.error-message');
    
    if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        document.querySelector('.login-form').insertBefore(errorDiv, document.querySelector('.login-form').firstChild);
    }
    
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
    
    // Scroll to error message
    errorDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        errorDiv.style.display = 'none';
    }, 5000);
}

function showSuccess(message) {
    let successDiv = document.querySelector('.success-message');
    
    if (!successDiv) {
        successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        document.querySelector('.login-form').insertBefore(successDiv, document.querySelector('.login-form').firstChild);
    }
    
    successDiv.textContent = message;
    successDiv.style.display = 'block';
    
    // Scroll to success message
    successDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function handleForgotPassword() {
    const email = document.getElementById('email').value || prompt('Please enter your email address:');
    
    if (email) {
        if (validateEmail(email)) {
            // Simulate sending reset email
            showSuccess(`Password reset instructions have been sent to ${email}`);
            
            // In a real application, you would make an API call here
            // fetch(`${API_BASE_URL}/auth/forgot-password`, {
            //     method: 'POST',
            //     headers: { 'Content-Type': 'application/json' },
            //     body: JSON.stringify({ email })
            // });
        } else {
            showError('Please enter a valid email address');
        }
    }
}

function handleSocialLogin(platform) {
    // For demo purposes - in real application, integrate with OAuth providers
    showError(`${platform} login is not yet implemented. Please use email login for now.`);
    
    // Example of how it would work:
    // if (platform === 'Google') {
    //     window.location.href = `${API_BASE_URL}/auth/google`;
    // } else if (platform === 'Facebook') {
    //     window.location.href = `${API_BASE_URL}/auth/facebook`;
    // }
}

// Real-time validation
document.addEventListener('DOMContentLoaded', function() {
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    
    if (emailInput) {
        emailInput.addEventListener('blur', function() {
            if (this.value && !validateEmail(this.value)) {
                showFieldError('email', 'Please enter a valid email address');
            } else {
                hideFieldError('email');
            }
        });
    }
    
    if (passwordInput) {
        passwordInput.addEventListener('input', function() {
            if (this.value && this.value.length < 6) {
                showFieldError('password', 'Password must be at least 6 characters');
            } else {
                hideFieldError('password');
            }
        });
    }
});