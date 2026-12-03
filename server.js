// ============================================
// To-Do Full-Stack App - Backend (REST API)
// Express serves the frontend AND a JSON API.
// Data is stored in a tasks.json file.
// ============================================
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'tasks.json');

// ---------- Middleware ----------
app.use(express.json());            // parse JSON request bodies
app.use(express.static(__dirname)); // serve index.html, style.css, app.js

// ---------- Helper functions (file storage) ----------
function loadTasks() {
  if (!fs.existsSync(DATA_FILE)) return [];
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveTasks(tasks) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
}

let nextId = loadTasks().reduce((max, t) => Math.max(max, t.id), 0) + 1;

// ---------- REST API routes ----------
// READ: get all tasks
app.get('/api/tasks', (req, res) => {
  res.json(loadTasks());
});

// CREATE: add a task
app.post('/api/tasks', (req, res) => {
  const text = (req.body.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Task text is required' });

  const task = { id: nextId++, text, done: false };
  const tasks = loadTasks();
  tasks.push(task);
  saveTasks(tasks);
  res.status(201).json(task);
});

// UPDATE: toggle done or rename a task
app.put('/api/tasks/:id', (req, res) => {
  const tasks = loadTasks();
  const task = tasks.find((t) => t.id === Number(req.params.id));
  if (!task) return res.status(404).json({ error: 'Task not found' });

  if (typeof req.body.done === 'boolean') task.done = req.body.done;
  if (req.body.text !== undefined) {
    const text = req.body.text.trim();
    if (!text) return res.status(400).json({ error: 'Task text is required' });
    task.text = text;
  }
  saveTasks(tasks);
  res.json(task);
});

// DELETE: remove a task
app.delete('/api/tasks/:id', (req, res) => {
  const tasks = loadTasks();
  const updated = tasks.filter((t) => t.id !== Number(req.params.id));
  if (updated.length === tasks.length) {
    return res.status(404).json({ error: 'Task not found' });
  }
  saveTasks(updated);
  res.status(204).end();
});

// Start server
app.listen(PORT, () =>
  console.log(`To-Do app running at http://localhost:${PORT}`)
);
