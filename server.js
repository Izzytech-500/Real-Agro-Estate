const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-here';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/agroestate', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

// User Schema
const userSchema = new mongoose.Schema({
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true },
    userType: { type: String, required: true, enum: ['buyer', 'seller', 'investor', 'agent'] },
    password: { type: String, required: true },
    agreeToTerms: { type: Boolean, required: true },
    newsletter: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Property Schema
const propertySchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    location: { type: String, required: true },
    price: { type: Number, required: true },
    size: { type: Number, required: true }, // in acres
    propertyType: { type: String, required: true, enum: ['farmland', 'ranch', 'orchard', 'vineyard', 'dairy'] },
    waterSource: { type: String, required: true },
    zoning: { type: String, required: true },
    features: [{ type: String }],
    images: [{ type: String }],
    status: { type: String, default: 'available', enum: ['available', 'sold', 'pending'] },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    contactInfo: {
        name: String,
        phone: String,
        email: String
    },
    coordinates: {
        lat: Number,
        lng: Number
    },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Payment Schema
const paymentSchema = new mongoose.Schema({
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    status: { type: String, default: 'pending', enum: ['pending', 'completed', 'failed', 'refunded'] },
    paymentMethod: { type: String, required: true },
    transactionId: String,
    createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Property = mongoose.model('Property', propertySchema);
const Payment = mongoose.model('Payment', paymentSchema);

// Authentication Middleware
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Access token required' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');
        
        if (!user) {
            return res.status(401).json({ message: 'User not found' });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(403).json({ message: 'Invalid or expired token' });
    }
};

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
    try {
        const { firstName, lastName, email, phone, userType, password, agreeToTerms, newsletter } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists with this email' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create new user
        const user = new User({
            firstName,
            lastName,
            email,
            phone,
            userType,
            password: hashedPassword,
            agreeToTerms,
            newsletter
        });

        await user.save();

        // Generate JWT token
        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });

        res.status(201).json({
            message: 'User created successfully',
            token,
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                userType: user.userType
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        // Check password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        // Generate JWT token
        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                userType: user.userType
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
    res.json({
        id: req.user._id,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        email: req.user.email,
        userType: req.user.userType
    });
});

// Properties Routes
app.get('/api/properties', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 6;
        const skip = (page - 1) * limit;

        // Build filter object
        let filter = { status: 'available' };

        if (req.query.location) {
            filter.location = { $regex: req.query.location, $options: 'i' };
        }

        if (req.query.type) {
            filter.propertyType = req.query.type;
        }

        if (req.query.minPrice) {
            filter.price = { ...filter.price, $gte: parseInt(req.query.minPrice) };
        }

        if (req.query.maxPrice) {
            filter.price = { ...filter.price, $lte: parseInt(req.query.maxPrice) };
        }

        if (req.query.minAcres) {
            filter.size = { ...filter.size, $gte: parseInt(req.query.minAcres) };
        }

        if (req.query.sizeMin) {
            filter.size = { ...filter.size, $gte: parseInt(req.query.sizeMin) };
        }

        if (req.query.sizeMax) {
            filter.size = { ...filter.size, $lte: parseInt(req.query.sizeMax) };
        }

        if (req.query.features) {
            const features = req.query.features.split(',');
            filter.features = { $in: features };
        }

        // Get total count for pagination
        const total = await Property.countDocuments(filter);
        const properties = await Property.find(filter)
            .populate('owner', 'firstName lastName email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.json({
            properties,
            currentPage: page,
            totalPages: Math.ceil(total / limit),
            totalProperties: total
        });

    } catch (error) {
        console.error('Properties fetch error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.get('/api/properties/:id', async (req, res) => {
    try {
        const property = await Property.findById(req.params.id)
            .populate('owner', 'firstName lastName email phone');

        if (!property) {
            return res.status(404).json({ message: 'Property not found' });
        }

        res.json(property);
    } catch (error) {
        console.error('Property fetch error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/properties', authenticateToken, async (req, res) => {
    try {
        const propertyData = {
            ...req.body,
            owner: req.user._id,
            contactInfo: {
                name: `${req.user.firstName} ${req.user.lastName}`,
                phone: req.user.phone,
                email: req.user.email
            }
        };

        const property = new Property(propertyData);
        await property.save();

        res.status(201).json({
            message: 'Property listed successfully',
            property
        });

    } catch (error) {
        console.error('Property creation error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Payment Routes
app.post('/api/payments/create-intent', authenticateToken, async (req, res) => {
    try {
        const { propertyId, paymentMethod } = req.body;

        // Verify property exists and is available
        const property = await Property.findById(propertyId);
        if (!property) {
            return res.status(404).json({ message: 'Property not found' });
        }

        if (property.status !== 'available') {
            return res.status(400).json({ message: 'Property is not available for purchase' });
        }

        // Create payment record
        const payment = new Payment({
            property: propertyId,
            buyer: req.user._id,
            seller: property.owner,
            amount: property.price,
            paymentMethod,
            status: 'pending'
        });

        await payment.save();

        // In a real application, you would integrate with Stripe, PayPal, etc.
        // For demo purposes, we'll simulate payment processing

        res.json({
            message: 'Payment intent created',
            paymentId: payment._id,
            amount: property.price,
            currency: 'USD'
        });

    } catch (error) {
        console.error('Payment creation error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/payments/confirm', authenticateToken, async (req, res) => {
    try {
        const { paymentId, transactionId } = req.body;

        const payment = await Payment.findById(paymentId)
            .populate('property')
            .populate('buyer')
            .populate('seller');

        if (!payment) {
            return res.status(404).json({ message: 'Payment not found' });
        }

        if (payment.buyer._id.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        // Update payment status
        payment.status = 'completed';
        payment.transactionId = transactionId;
        await payment.save();

        // Update property status
        const property = await Property.findById(payment.property._id);
        property.status = 'sold';
        await property.save();

        res.json({
            message: 'Payment completed successfully',
            payment: {
                id: payment._id,
                amount: payment.amount,
                status: payment.status,
                transactionId: payment.transactionId
            }
        });

    } catch (error) {
        console.error('Payment confirmation error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Serve frontend
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Frontend: http://localhost:${PORT}`);
    console.log(`API: http://localhost:${PORT}/api`);
});