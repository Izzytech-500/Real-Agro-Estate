// API Base URL - Update this to your backend URL
const API_BASE_URL = 'http://localhost:3000/api';

// Global state
let currentUser = null;
let properties = [];
let currentPage = 1;
const propertiesPerPage = 6;
let currentView = 'grid';
let currentFilters = {};

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    loadProperties();
    setupEventListeners();
});

// Check if user is logged in
async function checkAuthStatus() {
    try {
        const token = localStorage.getItem('token');
        if (token) {
            const response = await fetch(`${API_BASE_URL}/auth/me`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const user = await response.json();
                currentUser = user;
                updateUIForUser(user);
            } else {
                localStorage.removeItem('token');
            }
        }
    } catch (error) {
        console.error('Auth check failed:', error);
    }
}

// Update UI based on user authentication
function updateUIForUser(user) {
    const navAuth = document.getElementById('navAuth');
    const userMenu = document.getElementById('userMenu');
    const userName = document.getElementById('userName');
    
    if (user) {
        navAuth.style.display = 'none';
        userMenu.style.display = 'flex';
        userName.textContent = user.name;
    } else {
        navAuth.style.display = 'flex';
        userMenu.style.display = 'none';
    }
}

// Setup event listeners
function setupEventListeners() {
    // Logout functionality
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
    
    // List property button
    const listPropertyBtn = document.getElementById('listPropertyBtn');
    if (listPropertyBtn) {
        listPropertyBtn.addEventListener('click', function() {
            if (currentUser) {
                // Redirect to property listing page
                window.location.href = 'list-property.html';
            } else {
                // Redirect to login
                window.location.href = 'login.html';
            }
        });
    }
    
    // Modal functionality
    const modal = document.getElementById('propertyModal');
    const closeBtn = document.querySelector('.close');
    
    if (closeBtn) {
        closeBtn.addEventListener('click', function() {
            modal.style.display = 'none';
        });
    }
    
    window.addEventListener('click', function(event) {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
}

// Load properties from backend
async function loadProperties(filters = {}) {
    const loadingSpinner = document.getElementById('loadingSpinner');
    const propertiesView = document.getElementById('propertiesView');
    
    try {
        loadingSpinner.style.display = 'block';
        propertiesView.innerHTML = '';
        
        const queryParams = new URLSearchParams();
        queryParams.append('page', currentPage);
        queryParams.append('limit', propertiesPerPage);
        
        // Add filters to query params
        Object.keys(filters).forEach(key => {
            if (filters[key]) {
                queryParams.append(key, filters[key]);
            }
        });
        
        const response = await fetch(`${API_BASE_URL}/properties?${queryParams}`);
        
        if (response.ok) {
            const data = await response.json();
            properties = data.properties || [];
            displayProperties(properties);
            setupPagination(data.totalPages, data.currentPage);
        } else {
            throw new Error('Failed to load properties');
        }
    } catch (error) {
        console.error('Error loading properties:', error);
        propertiesView.innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-triangle"></i>
                <p>Failed to load properties. Please try again later.</p>
            </div>
        `;
    } finally {
        loadingSpinner.style.display = 'none';
    }
}

// Display properties in the view
function displayProperties(properties) {
    const propertiesView = document.getElementById('propertiesView');
    
    if (properties.length === 0) {
        propertiesView.innerHTML = `
            <div class="no-properties">
                <i class="fas fa-search"></i>
                <h3>No properties found</h3>
                <p>Try adjusting your search filters</p>
            </div>
        `;
        return;
    }
    
    if (currentView === 'grid') {
        propertiesView.className = 'properties-grid active';
        propertiesView.innerHTML = properties.map(property => `
            <div class="property-card" onclick="showPropertyDetails(${property.id})">
                <div class="property-image">
                    <img src="${property.images[0] || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'}" alt="${property.title}">
                    <div class="property-badge ${property.status}">${property.status}</div>
                </div>
                <div class="property-info">
                    <h3>${property.title}</h3>
                    <p class="property-location"><i class="fas fa-map-marker-alt"></i> ${property.location}</p>
                    <p class="property-description">${property.description.substring(0, 100)}...</p>
                    <div class="property-details">
                        <span><i class="fas fa-ruler-combined"></i> ${property.size} acres</span>
                        <span><i class="fas fa-tint"></i> ${property.waterSource}</span>
                    </div>
                    <div class="property-price">
                        <strong>$${property.price.toLocaleString()}</strong>
                        <button class="btn-view">View Details</button>
                    </div>
                </div>
            </div>
        `).join('');
    } else {
        propertiesView.className = 'properties-list active';
        propertiesView.innerHTML = properties.map(property => `
            <div class="property-item-list" onclick="showPropertyDetails(${property.id})">
                <div class="property-image">
                    <img src="${property.images[0] || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'}" alt="${property.title}">
                    <div class="property-badge ${property.status}">${property.status}</div>
                </div>
                <div class="property-info">
                    <div class="property-header">
                        <h3>${property.title}</h3>
                        <strong class="price">$${property.price.toLocaleString()}</strong>
                    </div>
                    <p class="property-location"><i class="fas fa-map-marker-alt"></i> ${property.location}</p>
                    <p class="property-description">${property.description}</p>
                    <div class="property-details">
                        <span><i class="fas fa-ruler-combined"></i> ${property.size} acres</span>
                        <span><i class="fas fa-tint"></i> ${property.waterSource}</span>
                        <span><i class="fas fa-map"></i> ${property.zoning}</span>
                    </div>
                    <button class="btn-view">View Details</button>
                </div>
            </div>
        `).join('');
    }
}

// Setup pagination
function setupPagination(totalPages, currentPage) {
    const pagination = document.getElementById('pagination');
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Previous button
    paginationHTML += `
        <button class="pagination-btn" onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>
            <i class="fas fa-chevron-left"></i> Previous
        </button>
    `;
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
            paginationHTML += `
                <button class="pagination-btn ${i === currentPage ? 'active' : ''}" onclick="changePage(${i})">
                    ${i}
                </button>
            `;
        } else if (i === currentPage - 2 || i === currentPage + 2) {
            paginationHTML += `<span class="pagination-dots">...</span>`;
        }
    }
    
    // Next button
    paginationHTML += `
        <button class="pagination-btn" onclick="changePage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>
            Next <i class="fas fa-chevron-right"></i>
        </button>
    `;
    
    pagination.innerHTML = paginationHTML;
}

// Change page
function changePage(page) {
    currentPage = page;
    loadProperties(currentFilters);
    window.scrollTo({ top: document.getElementById('properties').offsetTop - 100, behavior: 'smooth' });
}

// Change view between grid and list
function changeView(view) {
    currentView = view;
    const viewBtns = document.querySelectorAll('.view-btn');
    viewBtns.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    displayProperties(properties);
}

// Search properties
async function searchProperties() {
    const location = document.getElementById('searchLocation').value;
    const type = document.getElementById('propertyType').value;
    const minPrice = document.getElementById('minPrice').value;
    const maxPrice = document.getElementById('maxPrice').value;
    const minAcres = document.getElementById('minAcres').value;
    
    currentFilters = {
        location,
        type,
        minPrice,
        maxPrice,
        minAcres
    };
    
    currentPage = 1;
    await loadProperties(currentFilters);
}

// Apply advanced filters
async function applyAdvancedFilters() {
    const priceMin = document.getElementById('priceMin').value;
    const priceMax = document.getElementById('priceMax').value;
    const sizeMin = document.getElementById('sizeMin').value;
    const sizeMax = document.getElementById('sizeMax').value;
    
    const features = [];
    document.querySelectorAll('input[name="features"]:checked').forEach(checkbox => {
        features.push(checkbox.value);
    });
    
    currentFilters = {
        ...currentFilters,
        priceMin,
        priceMax,
        sizeMin,
        sizeMax,
        features: features.join(',')
    };
    
    currentPage = 1;
    await loadProperties(currentFilters);
}

// Toggle advanced filters
function toggleFilters() {
    const filters = document.getElementById('advancedFilters');
    const arrow = document.getElementById('filtersArrow');
    
    filters.classList.toggle('show');
    arrow.classList.toggle('fa-chevron-down');
    arrow.classList.toggle('fa-chevron-up');
}

// Show property details in modal
async function showPropertyDetails(propertyId) {
    try {
        const response = await fetch(`${API_BASE_URL}/properties/${propertyId}`);
        
        if (response.ok) {
            const property = await response.json();
            showPropertyModal(property);
        } else {
            throw new Error('Failed to load property details');
        }
    } catch (error) {
        console.error('Error loading property details:', error);
        alert('Failed to load property details. Please try again.');
    }
}

// Show property modal with details
function showPropertyModal(property) {
    const modal = document.getElementById('propertyModal');
    const modalContent = document.getElementById('modalContent');
    
    modalContent.innerHTML = `
        <div class="property-details">
            <div class="property-gallery">
                <div class="main-image">
                    <img src="${property.images[0] || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'}" alt="${property.title}">
                </div>
                ${property.images.slice(1, 5).map(img => `
                    <img src="${img}" alt="${property.title}" onclick="changeMainImage(this.src)">
                `).join('')}
            </div>
            
            <h2>${property.title}</h2>
            <p class="property-location"><i class="fas fa-map-marker-alt"></i> ${property.location}</p>
            <p class="property-description">${property.description}</p>
            
            <div class="property-meta">
                <div class="meta-item">
                    <i class="fas fa-dollar-sign"></i>
                    <span class="label">Price</span>
                    <span class="value">$${property.price.toLocaleString()}</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-ruler-combined"></i>
                    <span class="label">Size</span>
                    <span class="value">${property.size} acres</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-tint"></i>
                    <span class="label">Water Source</span>
                    <span class="value">${property.waterSource}</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-map"></i>
                    <span class="label">Zoning</span>
                    <span class="value">${property.zoning}</span>
                </div>
            </div>
            
            <div class="property-features">
                <h3>Features</h3>
                <div class="features-grid">
                    ${property.features.map(feature => `
                        <div class="feature-item">
                            <i class="fas fa-check"></i>
                            <span>${feature}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <div class="property-actions">
                <button class="btn-contact" onclick="contactSeller(${property.id})">
                    <i class="fas fa-envelope"></i> Contact Seller
                </button>
                <button class="btn-buy" onclick="startPurchase(${property.id})">
                    <i class="fas fa-shopping-cart"></i> Start Purchase
                </button>
            </div>
        </div>
    `;
    
    modal.style.display = 'block';
}

// Featured Properties Slider
let currentSlide = 0;
let featuredProperties = [];
let slideInterval;

// Initialize featured properties slider
function initializeFeaturedSlider() {
    loadFeaturedProperties();
    setupSliderControls();
    startAutoSlide();
}

// Load featured properties
async function loadFeaturedProperties() {
    try {
        const response = await fetch(`${API_BASE_URL}/properties?featured=true&limit=6`);
        
        if (response.ok) {
            const data = await response.json();
            featuredProperties = data.properties || getDefaultFeaturedProperties();
            renderFeaturedSlider();
        } else {
            throw new Error('Failed to load featured properties');
        }
    } catch (error) {
        console.error('Error loading featured properties:', error);
        // Use default properties if API fails
        featuredProperties = getDefaultFeaturedProperties();
        renderFeaturedSlider();
    }
}

// Default featured properties (fallback)
function getDefaultFeaturedProperties() {
    return [
        {
            id: 1,
            title: "Green Valley Farm",
            location: "California, USA",
            price: 2500000,
            size: 500,
            type: "farmland",
            waterSource: "Irrigation",
            image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
            features: ["Irrigation System", "Modern Facilities", "Fertile Soil"]
        },
        {
            id: 2,
            title: "Sunset Ranch",
            location: "Texas, USA",
            price: 1800000,
            size: 200,
            type: "ranch",
            waterSource: "Well",
            image: "https://images.unsplash.com/photo-1472653525501-d235c7d7b5b1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
            features: ["Livestock Facilities", "Farmhouse", "Barn"]
        },
        {
            id: 3,
            title: "Riverbend Orchard",
            location: "Oregon, USA",
            price: 3200000,
            size: 150,
            type: "orchard",
            waterSource: "River",
            image: "https://images.unsplash.com/photo-1500595046743-cd271d694d30?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
            features: ["Fruit Trees", "Processing Facility", "Storage"]
        },
        {
            id: 4,
            title: "Golden Fields Farm",
            location: "Kansas, USA",
            price: 1950000,
            size: 350,
            type: "farmland",
            waterSource: "Irrigation",
            image: "https://images.unsplash.com/photo-1423666639041-f56000c27a9a?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
            features: ["Grain Storage", "Equipment Shed", "Access Road"]
        },
        {
            id: 5,
            title: "Mountain View Vineyard",
            location: "Napa Valley, USA",
            price: 4500000,
            size: 120,
            type: "vineyard",
            waterSource: "Spring",
            image: "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
            features: ["Wine Production", "Tasting Room", "Event Space"]
        },
        {
            id: 6,
            title: "Prairie Wind Ranch",
            location: "Montana, USA",
            price: 2750000,
            size: 600,
            type: "ranch",
            waterSource: "Multiple Wells",
            image: "https://images.unsplash.com/photo-1500595046743-cd271d694d30?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
            features: ["Cattle Facilities", "Horse Barn", "Hunting Rights"]
        }
    ];
}

// Render featured properties slider
function renderFeaturedSlider() {
    const sliderTrack = document.getElementById('sliderTrack');
    const sliderIndicators = document.getElementById('sliderIndicators');
    
    if (!sliderTrack || !sliderIndicators) return;
    
    // Clear existing content
    sliderTrack.innerHTML = '';
    sliderIndicators.innerHTML = '';
    
    // Create slides
    featuredProperties.forEach((property, index) => {
        const slide = document.createElement('div');
        slide.className = 'featured-property-slide';
        slide.innerHTML = `
            <div class="featured-property-card" onclick="showPropertyDetails(${property.id})">
                <div class="featured-property-image">
                    <img src="${property.image}" alt="${property.title}">
                    <div class="featured-badge">Featured</div>
                </div>
                <div class="featured-property-info">
                    <h4>${property.title}</h4>
                    <p class="featured-property-location">
                        <i class="fas fa-map-marker-alt"></i> ${property.location}
                    </p>
                    <div class="featured-property-details">
                        <div class="featured-detail">
                            <i class="fas fa-ruler-combined"></i>
                            <span>${property.size} acres</span>
                        </div>
                        <div class="featured-detail">
                            <i class="fas fa-tint"></i>
                            <span>${property.waterSource}</span>
                        </div>
                        <div class="featured-detail">
                            <i class="fas fa-home"></i>
                            <span>${property.type}</span>
                        </div>
                        <div class="featured-detail">
                            <i class="fas fa-star"></i>
                            <span>Premium</span>
                        </div>
                    </div>
                    <div class="featured-property-price">
                        <div class="featured-price">
                            $${property.price.toLocaleString()}
                            <span>Total</span>
                        </div>
                        <button class="btn-featured-view">View Details</button>
                    </div>
                </div>
            </div>
        `;
        sliderTrack.appendChild(slide);
        
        // Create indicator
        const indicator = document.createElement('div');
        indicator.className = `slider-indicator ${index === 0 ? 'active' : ''}`;
        indicator.addEventListener('click', () => goToSlide(index));
        sliderIndicators.appendChild(indicator);
    });
    
    updateSliderPosition();
}

// Setup slider controls
function setupSliderControls() {
    const prevBtn = document.querySelector('.prev-btn');
    const nextBtn = document.querySelector('.next-btn');
    
    if (prevBtn) {
        prevBtn.addEventListener('click', () => navigateSlider(-1));
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', () => navigateSlider(1));
    }
    
    // Pause auto-slide on hover
    const sliderContainer = document.querySelector('.slider-container');
    if (sliderContainer) {
        sliderContainer.addEventListener('mouseenter', pauseAutoSlide);
        sliderContainer.addEventListener('mouseleave', startAutoSlide);
    }
}

// Navigate slider
function navigateSlider(direction) {
    const totalSlides = featuredProperties.length;
    currentSlide = (currentSlide + direction + totalSlides) % totalSlides;
    updateSliderPosition();
    resetAutoSlide();
}

// Go to specific slide
function goToSlide(slideIndex) {
    currentSlide = slideIndex;
    updateSliderPosition();
    resetAutoSlide();
}

// Update slider position
function updateSliderPosition() {
    const sliderTrack = document.getElementById('sliderTrack');
    const indicators = document.querySelectorAll('.slider-indicator');
    
    if (!sliderTrack) return;
    
    sliderTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
    
    // Update active indicator
    indicators.forEach((indicator, index) => {
        indicator.classList.toggle('active', index === currentSlide);
    });
    
    // Update button states
    updateSliderButtons();
}

// Update slider button states
function updateSliderButtons() {
    const prevBtn = document.querySelector('.prev-btn');
    const nextBtn = document.querySelector('.next-btn');
    const totalSlides = featuredProperties.length;
    
    if (prevBtn) {
        prevBtn.disabled = currentSlide === 0;
    }
    
    if (nextBtn) {
        nextBtn.disabled = currentSlide === totalSlides - 1;
    }
}

// Auto-slide functionality
function startAutoSlide() {
    if (slideInterval) clearInterval(slideInterval);
    slideInterval = setInterval(() => {
        navigateSlider(1);
    }, 5000); // Change slide every 5 seconds
}

function pauseAutoSlide() {
    if (slideInterval) {
        clearInterval(slideInterval);
        slideInterval = null;
    }
}

function resetAutoSlide() {
    pauseAutoSlide();
    startAutoSlide();
}

// Update your existing DOMContentLoaded function
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    loadProperties();
    setupEventListeners();
    initializeFeaturedSlider(); // Add this line
    
    // Add quick stats section after hero
    addQuickStatsSection();
});

// Add quick stats section
function addQuickStatsSection() {
    const heroSearch = document.querySelector('.hero-search');
    if (heroSearch && !document.querySelector('.quick-stats')) {
        const quickStatsHTML = `
            <section class="quick-stats">
                <div class="container">
                    <div class="stats-grid">
                        <div class="stat-card">
                            <i class="fas fa-search"></i>
                            <h3>10,000+</h3>
                            <p>Active Buyers</p>
                        </div>
                        <div class="stat-card">
                            <i class="fas fa-map-marker-alt"></i>
                            <h3>25+</h3>
                            <p>States Covered</p>
                        </div>
                        <div class="stat-card">
                            <i class="fas fa-chart-line"></i>
                            <h3>15%</h3>
                            <p>Average ROI</p>
                        </div>
                        <div class="stat-card">
                            <i class="fas fa-clock"></i>
                            <h3>24/7</h3>
                            <p>Expert Support</p>
                        </div>
                    </div>
                </div>
            </section>
        `;
        heroSearch.insertAdjacentHTML('afterend', quickStatsHTML);
    }
}

// Enhanced search functionality for hero section
function searchProperties() {
    const location = document.getElementById('searchLocation').value;
    const type = document.getElementById('propertyType').value;
    const minPrice = document.getElementById('minPrice').value;
    const maxPrice = document.getElementById('maxPrice').value;
    
    currentFilters = {
        location,
        type,
        minPrice,
        maxPrice
    };
    
    currentPage = 1;
    loadProperties(currentFilters);
    
    // Scroll to properties section
    scrollToProperties();
}

// Scroll to properties section
function scrollToProperties() {
    const propertiesSection = document.getElementById('properties');
    if (propertiesSection) {
        propertiesSection.scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
    }
}

// Change main image in modal gallery
function changeMainImage(src) {
    const mainImage = document.querySelector('.main-image img');
    mainImage.src = src;
}

// Contact seller
function contactSeller(propertyId) {
    if (!currentUser) {
        alert('Please login to contact sellers.');
        window.location.href = 'login.html';
        return;
    }
    
    // Implement contact functionality
    alert('Contact form would open here for property ID: ' + propertyId);
}

// Start purchase process
function startPurchase(propertyId) {
    if (!currentUser) {
        alert('Please login to purchase properties.');
        window.location.href = 'login.html';
        return;
    }
    
    window.location.href = `checkout.html?propertyId=${propertyId}`;
}

// Logout function
function logout() {
    localStorage.removeItem('token');
    currentUser = null;
    updateUIForUser(null);
    window.location.reload();
}

// Scroll to properties section
function scrollToProperties() {
    document.getElementById('properties').scrollIntoView({ 
        behavior: 'smooth' 
    });
}

// Mobile Navigation Toggle (keep existing functionality)
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('nav-menu');

if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
    });
}

// Close mobile menu when clicking on a link
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        hamburger.classList.remove('active');
        navMenu.classList.remove('active');
    });
});

// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});