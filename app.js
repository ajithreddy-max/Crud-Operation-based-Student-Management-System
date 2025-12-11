const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/simple_crud_db';

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Routes
const studentsRouter = require('./routes/students');
app.use('/api/students', studentsRouter);

// Fallback to frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: 'An unexpected error occurred'
  });
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Application specific logging, throwing an error, or other logic here
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1); // Exit the process to avoid undefined behavior
});

// Connect to MongoDB and start server
console.log('Attempting to connect to MongoDB...');
console.log('If MongoDB is not installed, the app will still start but CRUD operations will not work.');

mongoose
  .connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => {
    console.log('Connected to MongoDB successfully!');
    const server = app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
    
    // Handle server errors
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Please choose a different port.`);
      } else {
        console.error('Server error:', err);
      }
    });
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB. The app will still start but CRUD operations will not work.');
    console.error('To use MongoDB:');
    console.error('1. Install MongoDB locally, or');
    console.error('2. Sign up for a free MongoDB Atlas account and update the MONGO_URI in .env');
    console.error('');
    console.error('For now, the server will start but database operations will return errors.');
    
    // Start server even without MongoDB connection
    const server = app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT} (without database)`));
    
    // Handle server errors
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Please choose a different port.`);
      } else {
        console.error('Server error:', err);
      }
    });
  });