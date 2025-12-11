const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const mongoose = require('mongoose');

// Middleware to check if MongoDB is connected
const checkMongoDBConnection = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ 
      error: 'Database connection failed',
      message: 'MongoDB is not connected. Please ensure MongoDB is running and properly configured.'
    });
  }
  next();
};

// Apply the middleware to all routes
router.use(checkMongoDBConnection);

// GET /api/students - list all students
router.get('/', async (req, res) => {
  try {
    const students = await Student.find().sort({ createdAt: -1 });
    res.json(students);
  } catch (err) {
    console.error('Error fetching students:', err);
    res.status(500).json({ error: 'Server error', message: err.message });
  }
});

// GET /api/students/:id - get a single student
router.get('/:id', async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ error: 'Student not found' });
    res.json(student);
  } catch (err) {
    console.error('Error fetching student:', err);
    if (err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid ID format' });
    }
    res.status(500).json({ error: 'Server error', message: err.message });
  }
});

// POST /api/students - create
router.post('/', async (req, res) => {
  try {
    const { name, email, age, course, grade } = req.body;
    // Basic validation
    if (!name || !email || !age || !course) {
      return res.status(400).json({ error: 'Name, email, age, and course are required' });
    }
    const student = new Student({ name, email, age, course, grade });
    await student.save();
    res.status(201).json(student);
  } catch (err) {
    console.error('Error creating student:', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: 'Validation error', message: err.message });
    }
    res.status(500).json({ error: 'Server error', message: err.message });
  }
});

// PUT /api/students/:id - update
router.put('/:id', async (req, res) => {
  try {
    const { name, email, age, course, grade } = req.body;
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { name, email, age, course, grade },
      { new: true, runValidators: true }
    );
    if (!student) return res.status(404).json({ error: 'Student not found' });
    res.json(student);
  } catch (err) {
    console.error('Error updating student:', err);
    if (err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid ID format' });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: 'Validation error', message: err.message });
    }
    res.status(500).json({ error: 'Server error', message: err.message });
  }
});

// DELETE /api/students/:id - delete
router.delete('/:id', async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ error: 'Student not found' });
    res.json({ message: 'Student deleted' });
  } catch (err) {
    console.error('Error deleting student:', err);
    if (err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid ID format' });
    }
    res.status(500).json({ error: 'Server error', message: err.message });
  }
});

module.exports = router;