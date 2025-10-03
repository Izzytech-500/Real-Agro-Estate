const API_BASE_URL = 'http://localhost:3000/api';

document.addEventListener('DOMContentLoaded', function() {
    initializePasswordStrength();
    setupEventListeners();
});

function setupEventListeners() {
    const form = document.getElementById('registerForm');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const togglePasswordBtn = document.getElementById('togglePassword');

    // Form submission
    form.addEventListener('submit', handleRegistration);

    // Password strength indicator
    passwordInput.addEventListener('input', updatePasswordStrength);

    // Password confirmation validation
    confirmPasswordInput.addEventListener('input', validatePasswordMatch);

    // Toggle password visibility
    if (togglePasswordBtn) {
        togglePasswordBtn.addEventListener('click', function() {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            this.innerHTML = type === 'password' ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash"></i>';
        });
    }
}

function initializePasswordStrength() {
    const passwordStrength = document.getElementById('passwordStrength');
    if (passwordStrength) {
        passwordStrength.style.display = 'none';
    }
}

function updatePasswordStrength() {
    const password = document.getElementById('password').value;
    const strengthBar = document.querySelector('.strength-bar');
    const strengthText = document.querySelector('.strength-text');
    const passwordStrength = document.getElementById('passwordStrength');

    if (password.length === 0) {
        passwordStrength.style.display = 'none';
        return;
    }

    passwordStrength.style.display = 'block';

    let strength = 0;
    let feedback = '';

    // Length check
    if (password.length >= 8) strength += 25;
    
    // Lowercase and uppercase check
    if (/[a-z]/.test(password)) strength += 25;
    if (/[A-Z]/.test(password)) strength += 25;
    
    // Numbers and special characters check
    if (/[0-9]/.test(password)) strength += 15;
    if (/[^A-Za-z0-9]/.test(password)) strength += 10;

    // Update strength bar and text
    strengthBar.className = 'strength-bar';
    
    if (strength < 50) {
        strengthBar.classList.add('weak');
        feedback = 'Weak password';
    } else if (strength < 80) {
        strengthBar.classList.add('medium');
        feedback = 'Medium strength';
    } else {
        strengthBar.classList.add('strong');
        feedback = 'Strong password';
    }

    strengthText.textContent = feedback;
}

function validatePasswordMatch() {
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const confirmInput = document.getElementById('confirmPassword');

    if (confirmPassword.length > 0 && password !== confirmPassword) {
        confirmInput.classList.add('error');
        showFieldError('confirmPassword', 'Passwords do not match');
    } else {
        confirmInput.classList.remove('error');
        hideFieldError('confirmPassword');
    }
}

function showFieldError(fieldId, message) {
    let errorElement = document.getElementById(`${fieldId}Error`);
    
    if (!errorElement) {
        const input = document.getElementById(fieldId);
        errorElement = document.createElement('div');
        errorElement.id = `${fieldId}Error`;
        errorElement.className = 'field-error';
        errorElement.style.cssText = `
            color: var(--error-color);
            font-size: 0.8rem;
            margin-top: 5px;
        `;
        input.parentNode.appendChild(errorElement);
    }
    
    errorElement.textContent = message;
    errorElement.style.display = 'block';
}

function hideFieldError(fieldId) {
    const errorElement = document.getElementById(`${fieldId}Error`);
    if (errorElement) {
        errorElement.style.display = 'none';
    }
}

async function handleRegistration(event) {
    event.preventDefault();
    
    const form = event.target;
    const submitBtn = form.querySelector('.register-btn');
    const originalText = submitBtn.innerHTML;

    // Validate form
    if (!validateForm()) {
        return;
    }

    // Show loading state
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Account...';
    submitBtn.disabled = true;

    try {
        const formData = {
            firstName: document.getElementById('firstName').value,
            lastName: document.getElementById('lastName').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            userType: document.getElementById('userType').value,
            password: document.getElementById('password').value,
            agreeToTerms: document.querySelector('input[name="terms"]').checked,
            newsletter: document.querySelector('input[name="newsletter"]').checked
        };

        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (response.ok) {
            showSuccess('Registration successful! Redirecting to login...');
            
            // Redirect to login page after success
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
        } else {
            throw new Error(data.message || 'Registration failed');
        }

    } catch (error) {
        console.error('Registration error:', error);
        showError(error.message || 'Registration failed. Please try again.');
    } finally {
        // Reset button state
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

function validateForm() {
    let isValid = true;

    // Clear previous errors
    clearErrors();

    // Required fields validation
    const requiredFields = ['firstName', 'lastName', 'email', 'phone', 'userType', 'password', 'confirmPassword'];
    requiredFields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (!field.value.trim()) {
            showFieldError(fieldId, 'This field is required');
            field.classList.add('error');
            isValid = false;
        }
    });

    // Email validation
    const email = document.getElementById('email').value;
    if (email && !validateEmail(email)) {
        showFieldError('email', 'Please enter a valid email address');
        document.getElementById('email').classList.add('error');
        isValid = false;
    }

    // Phone validation
    const phone = document.getElementById('phone').value;
    if (phone && !validatePhone(phone)) {
        showFieldError('phone', 'Please enter a valid phone number');
        document.getElementById('phone').classList.add('error');
        isValid = false;
    }

    // Password match validation
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    if (password && confirmPassword && password !== confirmPassword) {
        showFieldError('confirmPassword', 'Passwords do not match');
        document.getElementById('confirmPassword').classList.add('error');
        isValid = false;
    }

    // Password strength validation
    if (password && password.length < 8) {
        showFieldError('password', 'Password must be at least 8 characters long');
        document.getElementById('password').classList.add('error');
        isValid = false;
    }

    // Terms agreement validation
    const termsAgreed = document.querySelector('input[name="terms"]').checked;
    if (!termsAgreed) {
        showError('You must agree to the Terms of Service and Privacy Policy');
        isValid = false;
    }

    return isValid;
}

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validatePhone(phone) {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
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
        document.querySelector('.register-form').insertBefore(errorDiv, document.querySelector('.register-form').firstChild);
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
        document.querySelector('.register-form').insertBefore(successDiv, document.querySelector('.register-form').firstChild);
    }
    
    successDiv.textContent = message;
    successDiv.style.display = 'block';
    
    // Scroll to success message
    successDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
}