// ============================================
// To-Do Full-Stack App - Frontend logic
// Talks to the Express REST API using fetch().
// Features: CRUD, filters, search, inline editing.
// ============================================
const API = '/api/tasks';

const form = document.getElementById('taskForm');
const input = document.getElementById('taskInput');
const list = document.getElementById('taskList');
const summary = document.getElementById('summary');
const empty = document.getElementById('empty');
const barFill = document.getElementById('barFill');
const searchInput = document.getElementById('searchInput');
const filterBar = document.getElementById('filterBar');
const clearBtn = document.getElementById('clearDone');

// ---------- UI state (client-side only) ----------
let filter = 'all'; // 'all' | 'active' | 'done'
let search = '';

// ---------- READ: fetch tasks, apply filter + search, render ----------
async function refresh() {
  const res = await fetch(API);
  const tasks = await res.json();

  let shown = tasks;
  if (filter === 'active') shown = shown.filter((t) => !t.done);
  if (filter === 'done') shown = shown.filter((t) => t.done);
  if (search) {
    const q = search.toLowerCase();
    shown = shown.filter((t) => t.text.toLowerCase().includes(q));
  }

  render(shown, tasks);
}

function render(shown, all) {
  list.innerHTML = '';
  shown.forEach((task) => {
    const li = document.createElement('li');
    li.className = task.done ? 'done' : '';

    // Checkbox toggles done (UPDATE)
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.onchange = () => toggleTask(task);

    const text = document.createElement('span');
    text.textContent = task.text;

    // Double-click the text to edit it inline
    text.ondblclick = () => startEdit(li, task);

    // Delete button (DELETE)
    const delBtn = document.createElement('button');
    delBtn.textContent = 'Delete';
    delBtn.className = 'delete';
    delBtn.onclick = () => deleteTask(task.id);

    li.append(checkbox, text, delBtn);
    list.appendChild(li);
  });

  // Show a friendly message when there is nothing to show
  empty.style.display = shown.length ? 'none' : 'block';
  empty.textContent = search
    ? `No tasks match "${search}"`
    : 'No tasks yet — add your first one above ✨';

  const done = all.filter((t) => t.done).length;
  summary.textContent = `${done} of ${all.length} tasks completed`;

  // Progress bar (width % = completed share)
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;
  barFill.style.width = pct + '%';

  // Enable "Clear completed" only when there is something to clear
  clearBtn.style.display = done ? 'inline-block' : 'none';
}

// ---------- Inline editing (UPDATE text) ----------
function startEdit(li, task) {
  const span = li.querySelector('span');
  const editBox = document.createElement('input');
  editBox.type = 'text';
  editBox.value = task.text;
  editBox.className = 'edit-box';
  li.replaceChild(editBox, span);
  editBox.focus();

  const commit = async () => {
    const text = editBox.value.trim();
    if (text && text !== task.text) {
      await fetch(`${API}/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
    }
    refresh();
  };
  editBox.onblur = commit;
  editBox.onkeydown = (e) => {
    if (e.key === 'Enter') editBox.blur();
    if (e.key === 'Escape') { editBox.onblur = null; refresh(); }
  };
}

// ---------- CREATE ----------
async function addTask(e) {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  input.value = '';
  refresh();
}

// ---------- UPDATE (toggle done) ----------
async function toggleTask(task) {
  await fetch(`${API}/${task.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ done: !task.done }),
  });
  refresh();
}

// ---------- DELETE (single) ----------
async function deleteTask(id) {
  await fetch(`${API}/${id}`, { method: 'DELETE' });
  refresh();
}

// ---------- DELETE (all completed at once) ----------
async function clearCompleted() {
  const res = await fetch(API);
  const tasks = await res.json();
  const doneTasks = tasks.filter((t) => t.done);
  await Promise.all(
    doneTasks.map((t) => fetch(`${API}/${t.id}`, { method: 'DELETE' }))
  );
  refresh();
}

// ---------- Events ----------
form.addEventListener('submit', addTask);
searchInput.addEventListener('input', () => {
  search = searchInput.value.trim();
  refresh();
});
filterBar.addEventListener('click', (e) => {
  if (!e.target.matches('button')) return;
  filter = e.target.dataset.filter;
  filterBar
    .querySelectorAll('button')
    .forEach((b) => b.classList.toggle('active', b === e.target));
  refresh();
});
clearBtn.addEventListener('click', clearCompleted);

refresh();
