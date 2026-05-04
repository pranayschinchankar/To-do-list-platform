// =============================================
//  HELPER FUNCTIONS - localStorage
// =============================================

function getUsers() {
  return JSON.parse(localStorage.getItem('todo_users') || '[]');
}

function saveUsers(users) {
  localStorage.setItem('todo_users', JSON.stringify(users));
}

function getSession() {
  return localStorage.getItem('todo_session');
}

function setSession(username) {
  localStorage.setItem('todo_session', username);
}

function clearSession() {
  localStorage.removeItem('todo_session');
}

function getTasks(username) {
  const all = JSON.parse(localStorage.getItem('todo_tasks') || '{}');
  return all[username] || [];
}

function saveTasks(username, tasks) {
  const all = JSON.parse(localStorage.getItem('todo_tasks') || '{}');
  all[username] = tasks;
  localStorage.setItem('todo_tasks', JSON.stringify(all));
}

function showError(id) {
  document.getElementById(id).style.display = 'block';
}

function hideAllErrors(ids) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}

// =============================================
//  AUTH - REGISTER
// =============================================

function register() {
  hideAllErrors(['err-name','err-user','err-taken','err-pass']);

  const name = document.getElementById('regName').value.trim();
  const user = document.getElementById('regUser').value.trim();
  const pass = document.getElementById('regPass').value.trim();

  let valid = true;

  if (!name) { showError('err-name'); valid = false; }
  if (!user) { showError('err-user'); valid = false; }
  if (pass.length < 4) { showError('err-pass'); valid = false; }
  if (!valid) return;

  const users = getUsers();
  const exists = users.find(u => u.username === user);
  if (exists) { showError('err-taken'); return; }

  users.push({ name, username: user, password: pass });
  saveUsers(users);

  alert('Registration successful! Please login.');
  window.location.href = 'index.html';
}

// =============================================
//  AUTH - LOGIN
// =============================================

function login() {
  hideAllErrors(['err-user','err-pass','err-invalid']);

  const user = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value.trim();

  let valid = true;
  if (!user) { showError('err-user'); valid = false; }
  if (!pass) { showError('err-pass'); valid = false; }
  if (!valid) return;

  const users = getUsers();
  const found = users.find(u => u.username === user && u.password === pass);

  if (!found) {
    showError('err-invalid');
    return;
  }

  setSession(user);
  window.location.href = 'tasks.html';
}

// =============================================
//  AUTH - LOGOUT
// =============================================

function logout() {
  clearSession();
  window.location.href = 'index.html';
}

// =============================================
//  TASKS PAGE - INIT
// =============================================

let currentFilter = 'all';
let currentUser   = '';

function initTasksPage() {
  const session = getSession();
  if (!session) {
    window.location.href = 'index.html';
    return;
  }

  currentUser = session;

  // Show username in navbar
  const users = getUsers();
  const user  = users.find(u => u.username === session);
  document.getElementById('navUser').textContent = user ? user.name : session;

  renderTasks();
}

// =============================================
//  ADD TASK
// =============================================

function addTask() {
  const title = document.getElementById('taskTitle').value.trim();
  const desc  = document.getElementById('taskDesc').value.trim();

  if (!title) {
    alert('Please enter a task title.');
    return;
  }

  const tasks = getTasks(currentUser);
  tasks.unshift({
    id:        Date.now(),
    title:     title,
    desc:      desc,
    completed: false,
    createdAt: new Date().toLocaleDateString()
  });

  saveTasks(currentUser, tasks);

  document.getElementById('taskTitle').value = '';
  document.getElementById('taskDesc').value  = '';

  renderTasks();
}

// =============================================
//  TOGGLE COMPLETE
// =============================================

function toggleTask(id) {
  let tasks = getTasks(currentUser);
  tasks = tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
  saveTasks(currentUser, tasks);
  renderTasks();
}

// =============================================
//  DELETE TASK
// =============================================

function deleteTask(id) {
  if (!confirm('Delete this task?')) return;
  let tasks = getTasks(currentUser);
  tasks = tasks.filter(t => t.id !== id);
  saveTasks(currentUser, tasks);
  renderTasks();
}

// =============================================
//  EDIT TASK - OPEN MODAL
// =============================================

function openEdit(id) {
  const tasks = getTasks(currentUser);
  const task  = tasks.find(t => t.id === id);
  if (!task) return;

  document.getElementById('editId').value    = id;
  document.getElementById('editTitle').value = task.title;
  document.getElementById('editDesc').value  = task.desc;

  const modal = new bootstrap.Modal(document.getElementById('editModal'));
  modal.show();
}

// =============================================
//  EDIT TASK - SAVE
// =============================================

function saveEdit() {
  const id    = parseInt(document.getElementById('editId').value);
  const title = document.getElementById('editTitle').value.trim();
  const desc  = document.getElementById('editDesc').value.trim();

  if (!title) { alert('Title cannot be empty.'); return; }

  let tasks = getTasks(currentUser);
  tasks = tasks.map(t => t.id === id ? { ...t, title, desc } : t);
  saveTasks(currentUser, tasks);

  bootstrap.Modal.getInstance(document.getElementById('editModal')).hide();
  renderTasks();
}

// =============================================
//  FILTER TABS
// =============================================

function setFilter(filter) {
  currentFilter = filter;
  ['all','pending','completed'].forEach(f => {
    document.getElementById('tab-' + f).classList.toggle('active', f === filter);
  });
  renderTasks();
}

// =============================================
//  RENDER TASKS
// =============================================

function renderTasks() {
  const tasks = getTasks(currentUser);

  const total     = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending   = total - completed;

  document.getElementById('totalCount').textContent     = total;
  document.getElementById('pendingCount').textContent   = pending;
  document.getElementById('completedCount').textContent = completed;

  let filtered = tasks;
  if (currentFilter === 'pending')   filtered = tasks.filter(t => !t.completed);
  if (currentFilter === 'completed') filtered = tasks.filter(t => t.completed);

  const listEl = document.getElementById('taskList');
  const emptyEl = document.getElementById('emptyMsg');

  if (filtered.length === 0) {
    listEl.innerHTML = '';
    emptyEl.style.display = 'block';
    return;
  }

  emptyEl.style.display = 'none';

  listEl.innerHTML = filtered.map(task => `
    <div class="task-item ${task.completed ? 'completed' : ''}">
      <input
        type="checkbox"
        class="task-checkbox"
        ${task.completed ? 'checked' : ''}
        onchange="toggleTask(${task.id})"
      />
      <div class="task-body">
        <div class="task-title">${task.title}</div>
        ${task.desc ? `<div class="task-desc">${task.desc}</div>` : ''}
        <div class="task-desc" style="margin-top:4px;color:#bbb;font-size:0.75rem;">Added: ${task.createdAt}</div>
      </div>
      <div class="task-actions">
        <button class="btn-task btn-edit"   onclick="openEdit(${task.id})">Edit</button>
        <button class="btn-task btn-delete" onclick="deleteTask(${task.id})">Delete</button>
      </div>
    </div>
  `).join('');
}

// =============================================
//  AUTO-INIT based on current page
// =============================================

const page = window.location.pathname;
if (page.includes('tasks.html')) {
  initTasksPage();
}
