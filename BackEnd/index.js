const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;


app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  next();
});


app.use(express.json());


let users = [];

// Helper function to generate JWT token
function generateToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role }, 
    process.env.SECRET_KEY || 'fallback_secret_key_for_development', 
    { expiresIn: '1h' }
  );
}

// Route: Sign up a new user
app.post('/api/signup', async (req, res) => {
  const { email, username, password } = req.body;

  // Check if user already exists
  if (users.some((user) => user.email === email)) {
    return res.status(400).json({ message: 'Email already exists' });
  }

  // Hash the password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create a new user
  const newUser = {
    id: Date.now().toString(),
    email,
    username,
    password: hashedPassword,
    role: 'user', 
  };

  users.push(newUser);

  res.status(201).json({ message: 'User created successfully' });
});

// Route: User login
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  
  const user = users.find((u) => u.email === email);

  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  // Compare the provided password with the hashed password
  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  // Generate and send JWT token
  const token = generateToken(user);
  res.json({ token, user: { id: user.id, email: user.email, username: user.username, role: user.role } });
});

// Middleware to verify JWT token for protected routes
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  jwt.verify(token, process.env.SECRET_KEY || 'fallback_secret_key_for_development', (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid token' });
    }

    req.user = user; 
    next();
  });
}

// Protected route accessible only to authenticated users
app.get('/api/dashboard', authenticateToken, (req, res) => {
  res.json({ message: 'Welcome to the dashboard!', user: req.user });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Using SECRET_KEY: ${process.env.SECRET_KEY || 'fallback_secret_key_for_development'}`);
});