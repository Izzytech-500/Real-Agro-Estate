const API_BASE_URL = 'http://localhost:3000/api';

let currentProperty = null;
let currentStep = 1;
let paymentIntent = null;

document.addEventListener('DOMContentLoaded', function() {
    checkAuthentication();
    loadPropertyFromURL();
    setupPaymentMethods();
});

function checkAuthentication() {
    const token = localStorage.getItem('token');
    if (!token) {
        alert('Please login to purchase properties.');
        window.location.href = 'login.html';
        return;
    }
}

async function loadPropertyFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    const propertyId = urlParams.get('propertyId');

    if (!propertyId) {
        alert('No property specified.');
        window.location.href = 'index.html';
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/properties/${propertyId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            currentProperty = await response.json();
            displayPropertySummary();
            updateOrderSummary();
        } else {
            throw new Error('Failed to load property');
        }
    } catch (error) {
        console.error('Error loading property:', error);
        alert('Failed to load property details. Please try again.');
        window.location.href = 'index.html';
    }
}

function displayPropertySummary() {
    const propertySummary = document.getElementById('propertySummary');
    
    propertySummary.innerHTML = `
        <div class="property-header">
            <div class="property-image">
                <img src="${currentProperty.images[0] || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'}" alt="${currentProperty.title}">
            </div>
            <div class="property-info">
                <h3>${currentProperty.title}</h3>
                <p class="location">
                    <i class="fas fa-map-marker-alt"></i> ${currentProperty.location}
                </p>
                <p class="description">${currentProperty.description}</p>
            </div>
        </div>
        <div class="property-details-grid">
            <div class="detail-item">
                <span class="label">Price</span>
                <span class="value">$${currentProperty.price.toLocaleString()}</span>
            </div>
            <div class="detail-item">
                <span class="label">Size</span>
                <span class="value">${currentProperty.size} acres</span>
            </div>
            <div class="detail-item">
                <span class="label">Type</span>
                <span class="value">${currentProperty.propertyType}</span>
            </div>
            <div class="detail-item">
                <span class="label">Water Source</span>
                <span class="value">${currentProperty.waterSource}</span>
            </div>
        </div>
    `;
}

function updateOrderSummary() {
    const price = currentProperty.price;
    const fee = Math.round(price * 0.025); // 2.5% transaction fee
    const total = price + fee;

    document.getElementById('summaryPrice').textContent = `$${price.toLocaleString()}`;
    document.getElementById('summaryFee').textContent = `$${fee.toLocaleString()}`;
    document.getElementById('summaryTotal').textContent = `$${total.toLocaleString()}`;
}

function setupPaymentMethods() {
    const paymentMethods = document.querySelectorAll('.payment-method');
    
    paymentMethods.forEach(method => {
        method.addEventListener('click', function() {
            // Remove active class from all methods
            paymentMethods.forEach(m => m.classList.remove('active'));
            // Add active class to clicked method
            this.classList.add('active');
        });
    });
}

function nextStep(step) {
    // Validate current step
    if (currentStep === 1 && !validateStep1()) {
        return;
    }

    // Hide current step
    document.getElementById(`step${currentStep}`).classList.remove('active');
    document.querySelector(`.step[data-step="${currentStep}"]`).classList.remove('active');

    // Show next step
    currentStep = step;
    document.getElementById(`step${currentStep}`).classList.add('active');
    document.querySelector(`.step[data-step="${currentStep}"]`).classList.add('active');
}

function prevStep(step) {
    // Hide current step
    document.getElementById(`step${currentStep}`).classList.remove('active');
    document.querySelector(`.step[data-step="${currentStep}"]`).classList.remove('active');

    // Show previous step
    currentStep = step;
    document.getElementById(`step${currentStep}`).classList.add('active');
    document.querySelector(`.step[data-step="${currentStep}"]`).classList.add('active');
}

function validateStep1() {
    // Add any validation needed for step 1
    return true;
}

async function processPayment() {
    const submitBtn = document.querySelector('.btn-next');
    const originalText = submitBtn.innerHTML;

    try {
        // Show loading state
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        submitBtn.disabled = true;

        const token = localStorage.getItem('token');
        const paymentMethod = document.querySelector('.payment-method.active').dataset.method;

        // Create payment intent
        const intentResponse = await fetch(`${API_BASE_URL}/payments/create-intent`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                propertyId: currentProperty._id,
                paymentMethod: paymentMethod
            })
        });

        if (!intentResponse.ok) {
            throw new Error('Failed to create payment intent');
        }

        paymentIntent = await intentResponse.json();

        // Simulate payment processing (in real app, this would be with Stripe/PayPal)
        // For demo, we'll simulate successful payment after 2 seconds
        setTimeout(async () => {
            try {
                const confirmResponse = await fetch(`${API_BASE_URL}/payments/confirm`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        paymentId: paymentIntent.paymentId,
                        transactionId: generateTransactionId()
                    })
                });

                if (confirmResponse.ok) {
                    const result = await confirmResponse.json();
                    showConfirmation(result.payment);
                } else {
                    throw new Error('Payment confirmation failed');
                }
            } catch (error) {
                console.error('Payment confirmation error:', error);
                alert('Payment failed. Please try again.');
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        }, 2000);

    } catch (error) {
        console.error('Payment processing error:', error);
        alert('Payment processing failed. Please try again.');
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

function generateTransactionId() {
    return 'TXN_' + Math.random().toString(36).substr(2, 9).toUpperCase();
}

function showConfirmation(payment) {
    nextStep(3);
    
    // Update confirmation details
    document.getElementById('transactionId').textContent = payment.transactionId;
    document.getElementById('confirmedProperty').textContent = currentProperty.title;
    document.getElementById('confirmedAmount').textContent = `$${payment.amount.toLocaleString()}`;
    document.getElementById('transactionDate').textContent = new Date().toLocaleDateString();
}

function goToDashboard() {
    // Redirect to user dashboard (to be implemented)
    alert('Dashboard feature coming soon!');
    window.location.href = 'index.html';
}

function goToProperties() {
    window.location.href = 'index.html';
}

// Credit card input formatting
document.addEventListener('DOMContentLoaded', function() {
    const cardNumber = document.getElementById('cardNumber');
    const expiryDate = document.getElementById('expiryDate');
    const cvv = document.getElementById('cvv');

    if (cardNumber) {
        cardNumber.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
            let formattedValue = '';
            
            for (let i = 0; i < value.length; i++) {
                if (i > 0 && i % 4 === 0) {
                    formattedValue += ' ';
                }
                formattedValue += value[i];
            }
            
            e.target.value = formattedValue.substring(0, 19);
        });
    }

    if (expiryDate) {
        expiryDate.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\//g, '').replace(/[^0-9]/gi, '');
            
            if (value.length >= 2) {
                value = value.substring(0, 2) + '/' + value.substring(2, 4);
            }
            
            e.target.value = value.substring(0, 5);
        });
    }

    if (cvv) {
        cvv.addEventListener('input', function(e) {
            e.target.value = e.target.value.replace(/[^0-9]/gi, '').substring(0, 3);
        });
    }
});