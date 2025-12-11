# Simple MongoDB CRUD (Node + Express + Mongoose) - Student Records

This repository contains a minimal, easy-to-follow CRUD project that connects to MongoDB using Mongoose. It provides a REST API for a "students" resource and a tiny frontend to create, read, update, and delete student records.

---

## File structure

```
simple-mongodb-crud/
├─ package.json
├─ .env
├─ app.js
├─ models/
│  └─ Student.js
├─ routes/
│  └─ students.js
└─ public/
   ├─ index.html
   └─ main.js
```

---

## package.json

```json
{
  "name": "simple-mongodb-crud",
  "version": "1.0.0",
  "description": "A minimal CRUD app with Node, Express and MongoDB (Mongoose) for student records",
  "main": "app.js",
  "scripts": {
    "start": "node app.js",
    "dev": "nodemon app.js"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.0.0",
    "express": "^4.18.2",
    "mongoose": "^7.0.0"
  },
  "devDependencies": {
    "nodemon": "^2.0.22"
  }
}
```

---

## .env

```
MONGO_URI=mongodb://localhost:27017/simple_crud_db
PORT=7000
```

---

## app.js

```js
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
```

---

## models/Student.js

```js
const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  age: { type: Number, required: true },
  course: { type: String, required: true },
  grade: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Student', studentSchema);
```

---

## routes/students.js

```js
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
```

---

## public/index.html

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Student Details CRUD</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 900px; margin: 2rem auto; padding: 0 1rem; }
    .student { border: 1px solid #ddd; padding: 8px; margin-bottom: 8px; border-radius: 6px; }
    form { margin-bottom: 1.5rem; }
    input, select, textarea { width: 100%; padding: 8px; margin: 6px 0; box-sizing: border-box; }
    button { padding: 8px 12px; }
    .actions { margin-top: 8px; }
    h1 { color: #333; }
    .form-group { margin-bottom: 15px; }
    label { display: block; margin-bottom: 5px; font-weight: bold; }
  </style>
</head>
<body>
  <h1>Student Details CRUD</h1>

  <form id="student-form">
    <input type="hidden" id="student-id" />
    
    <div class="form-group">
      <label for="name">Name:</label>
      <input id="name" required />
    </div>
    
    <div class="form-group">
      <label for="email">Email:</label>
      <input id="email" type="email" required />
    </div>
    
    <div class="form-group">
      <label for="age">Age:</label>
      <input id="age" type="number" min="1" required />
    </div>
    
    <div class="form-group">
      <label for="course">Course:</label>
      <select id="course" required>
        <option value="">Select a course</option>
        <option value="Computer Science">Computer Science</option>
        <option value="Mathematics">Mathematics</option>
        <option value="Physics">Physics</option>
        <option value="Chemistry">Chemistry</option>
        <option value="Biology">Biology</option>
        <option value="English Literature">English Literature</option>
        <option value="History">History</option>
        <option value="Art">Art</option>
      </select>
    </div>
    
    <div class="form-group">
      <label for="grade">Grade:</label>
      <select id="grade">
        <option value="">Select a grade</option>
        <option value="A+">A+</option>
        <option value="A">A</option>
        <option value="A-">A-</option>
        <option value="B+">B+</option>
        <option value="B">B</option>
        <option value="B-">B-</option>
        <option value="C+">C+</option>
        <option value="C">C</option>
        <option value="C-">C-</option>
        <option value="D">D</option>
        <option value="F">F</option>
      </select>
    </div>
    
    <div class="actions">
      <button type="submit">Save Student</button>
      <button type="button" id="cancel-edit" style="display:none;">Cancel</button>
    </div>
  </form>

  <div id="students"></div>

  <script src="/main.js"></script>
</body>
</html>
```

---

## public/main.js

```js
const apiBase = '/api/students';

async function fetchStudents() {
  const res = await fetch(apiBase);
  const students = await res.json();
  const container = document.getElementById('students');
  container.innerHTML = students.map(studentToHtml).join('\n');
  attachButtons();
}

function studentToHtml(student) {
  return `
    <div class="student" data-id="${student._id}">
      <strong>${escapeHtml(student.name)}</strong>
      <p>Email: ${escapeHtml(student.email)}</p>
      <p>Age: ${escapeHtml(student.age.toString())}</p>
      <p>Course: ${escapeHtml(student.course)}</p>
      <p>Grade: ${escapeHtml(student.grade || 'Not assigned')}</p>
      <small>Created: ${new Date(student.createdAt).toLocaleString()}</small>
      <div class="actions">
        <button class="edit">Edit</button>
        <button class="delete">Delete</button>
      </div>
    </div>
  `;
}

function escapeHtml(s){
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function attachButtons(){
  document.querySelectorAll('.delete').forEach(btn => {
    btn.onclick = async (e) => {
      const id = e.target.closest('.student').dataset.id;
      if (!confirm('Delete this student record?')) return;
      await fetch(`${apiBase}/${id}`, { method: 'DELETE' });
      fetchStudents();
    };
  });

  document.querySelectorAll('.edit').forEach(btn => {
    btn.onclick = async (e) => {
      const id = e.target.closest('.student').dataset.id;
      const res = await fetch(`${apiBase}/${id}`);
      const student = await res.json();
      document.getElementById('student-id').value = student._id;
      document.getElementById('name').value = student.name;
      document.getElementById('email').value = student.email;
      document.getElementById('age').value = student.age;
      document.getElementById('course').value = student.course;
      document.getElementById('grade').value = student.grade || '';
      document.getElementById('cancel-edit').style.display = 'inline-block';
    };
  });
}

document.getElementById('student-form').onsubmit = async (e) => {
  e.preventDefault();
  const id = document.getElementById('student-id').value;
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const age = parseInt(document.getElementById('age').value);
  const course = document.getElementById('course').value;
  const grade = document.getElementById('grade').value;

  if (!name || !email || !age || !course) {
    alert('Name, email, age, and course are required');
    return;
  }

  const studentData = { name, email, age, course, grade };

  if (id) {
    await fetch(`${apiBase}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(studentData)
    });
  } else {
    await fetch(apiBase, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(studentData)
    });
  }

  document.getElementById('student-id').value = '';
  document.getElementById('name').value = '';
  document.getElementById('email').value = '';
  document.getElementById('age').value = '';
  document.getElementById('course').value = '';
  document.getElementById('grade').value = '';
  document.getElementById('cancel-edit').style.display = 'none';
  fetchStudents();
};

document.getElementById('cancel-edit').onclick = () => {
  document.getElementById('student-id').value = '';
  document.getElementById('name').value = '';
  document.getElementById('email').value = '';
  document.getElementById('age').value = '';
  document.getElementById('course').value = '';
  document.getElementById('grade').value = '';
  document.getElementById('cancel-edit').style.display = 'none';
};

// initial load
fetchStudents();
```

---

## README.md

```md
# Simple MongoDB CRUD (Node + Express + Mongoose) - Student Records

## Requirements
- Node.js (16+ recommended)
- MongoDB instance (local or Atlas)

## Setup
1. Clone or copy the project files.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and update `MONGO_URI` if needed.
4. Start MongoDB or ensure your Atlas cluster is accessible.
5. Run `npm run dev` to start with nodemon or `npm start`.
6. Open `http://localhost:7000` in your browser.

## What it demonstrates
- Mongoose model & schema for student records
- Express routing & middleware
- RESTful CRUD endpoints for students
- Simple frontend using Fetch API to call the REST API

## Extending the project
- Add validation with a library like `express-validator`.
- Add authentication (JWT / sessions).
- Add pagination, search, or file uploads.
```

---