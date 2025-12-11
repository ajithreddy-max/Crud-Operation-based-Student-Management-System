const apiBase = '/api/students';

// Theme toggle functionality
const themeToggle = document.getElementById('themeToggle');
const body = document.body;

// Check for saved theme preference or respect OS preference
const savedTheme = localStorage.getItem('theme');
const osPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

if (savedTheme === 'dark' || (!savedTheme && osPrefersDark)) {
  body.classList.add('dark-theme');
  themeToggle.textContent = '☀️ Light Mode';
} else {
  themeToggle.textContent = '🌙 Dark Mode';
}

themeToggle.addEventListener('click', () => {
  body.classList.toggle('dark-theme');
  
  if (body.classList.contains('dark-theme')) {
    themeToggle.textContent = '☀️ Light Mode';
    localStorage.setItem('theme', 'dark');
  } else {
    themeToggle.textContent = '🌙 Dark Mode';
    localStorage.setItem('theme', 'light');
  }
});

// Notification system
function showNotification(message, type = 'success') {
  const notification = document.getElementById('notification');
  notification.textContent = message;
  notification.className = `notification ${type} show`;
  
  setTimeout(() => {
    notification.classList.remove('show');
  }, 3000);
}

async function fetchStudents() {
  try {
    const res = await fetch(apiBase);
    const students = await res.json();
    const container = document.getElementById('students');
    
    if (students.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No Students Found</h3>
          <p>Add your first student using the form</p>
        </div>
      `;
    } else {
      container.innerHTML = students.map(studentToHtml).join('\n');
      attachButtons();
    }
  } catch (err) {
    showNotification('Failed to load students', 'error');
    console.error('Error fetching students:', err);
  }
}

function studentToHtml(student) {
  return `
    <div class="student" data-id="${student._id}">
      <strong>${escapeHtml(student.name)}</strong>
      <p><span>Email:</span> ${escapeHtml(student.email)}</p>
      <p><span>Age:</span> ${escapeHtml(student.age.toString())}</p>
      <p><span>Course:</span> ${escapeHtml(student.course)}</p>
      <p><span>Grade:</span> ${escapeHtml(student.grade || 'Not assigned')}</p>
      <small>Created: ${new Date(student.createdAt).toLocaleString()}</small>
      <div class="student-actions">
        <button class="edit edit-btn">✏️ Edit</button>
        <button class="delete delete-btn">🗑️ Delete</button>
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
      if (!confirm('Are you sure you want to delete this student record?')) return;
      
      try {
        const response = await fetch(`${apiBase}/${id}`, { method: 'DELETE' });
        if (response.ok) {
          showNotification('Student deleted successfully');
          fetchStudents();
        } else {
          const error = await response.json();
          showNotification(error.message || 'Failed to delete student', 'error');
        }
      } catch (err) {
        showNotification('Failed to delete student', 'error');
        console.error('Error deleting student:', err);
      }
    };
  });

  document.querySelectorAll('.edit').forEach(btn => {
    btn.onclick = async (e) => {
      const id = e.target.closest('.student').dataset.id;
      
      try {
        const res = await fetch(`${apiBase}/${id}`);
        const student = await res.json();
        
        document.getElementById('student-id').value = student._id;
        document.getElementById('name').value = student.name;
        document.getElementById('email').value = student.email;
        document.getElementById('age').value = student.age;
        document.getElementById('course').value = student.course;
        document.getElementById('grade').value = student.grade || '';
        document.getElementById('cancel-edit').style.display = 'inline-block';
        
        // Scroll to form
        document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
      } catch (err) {
        showNotification('Failed to load student data', 'error');
        console.error('Error fetching student:', err);
      }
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
    showNotification('Please fill in all required fields', 'error');
    return;
  }

  const studentData = { name, email, age, course, grade };

  try {
    let response;
    if (id) {
      // Update existing student
      response = await fetch(`${apiBase}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentData)
      });
    } else {
      // Create new student
      response = await fetch(apiBase, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentData)
      });
    }

    if (response.ok) {
      const student = await response.json();
      showNotification(id ? 'Student updated successfully' : 'Student added successfully');
      
      // Reset form
      document.getElementById('student-form').reset();
      document.getElementById('student-id').value = '';
      document.getElementById('cancel-edit').style.display = 'none';
      
      fetchStudents();
    } else {
      const error = await response.json();
      showNotification(error.message || 'Operation failed', 'error');
    }
  } catch (err) {
    showNotification('Operation failed', 'error');
    console.error('Error saving student:', err);
  }
};

document.getElementById('cancel-edit').onclick = () => {
  document.getElementById('student-form').reset();
  document.getElementById('student-id').value = '';
  document.getElementById('cancel-edit').style.display = 'none';
  showNotification('Edit cancelled');
};

// Initial load
fetchStudents();