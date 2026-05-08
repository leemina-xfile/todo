const STORAGE_KEY = 'todos_v1';

const state = {
  todos: [],
  filter: 'all',
  search: '',
  category: '',
  priority: '',
  sort: 'createdAt',
  editingId: null,
};

function init() {
  const stored = localStorage.getItem(STORAGE_KEY);
  state.todos = stored ? JSON.parse(stored) : [];
  bindEvents();
  render();
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.todos));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function addTodo({ title, priority, dueDate, category, tags }) {
  state.todos.unshift({
    id: generateId(),
    title: title.trim(),
    completed: false,
    priority,
    dueDate: dueDate || null,
    category: category.trim(),
    tags: parseTags(tags),
    createdAt: new Date().toISOString(),
  });
  save();
  render();
}

function updateTodo(id, data) {
  const idx = state.todos.findIndex(t => t.id === id);
  if (idx === -1) return;
  state.todos[idx] = {
    ...state.todos[idx],
    title: data.title.trim(),
    priority: data.priority,
    dueDate: data.dueDate || null,
    category: data.category.trim(),
    tags: parseTags(data.tags),
  };
  save();
  render();
}

function deleteTodo(id) {
  state.todos = state.todos.filter(t => t.id !== id);
  save();
  render();
}

function toggleTodo(id) {
  const todo = state.todos.find(t => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    save();
    render();
  }
}

function clearCompleted() {
  state.todos = state.todos.filter(t => !t.completed);
  save();
  render();
}

function parseTags(input) {
  return input.split(',').map(t => t.trim()).filter(Boolean);
}

function getFiltered() {
  let result = [...state.todos];

  if (state.filter === 'active')    result = result.filter(t => !t.completed);
  if (state.filter === 'completed') result = result.filter(t => t.completed);

  if (state.search) {
    const q = state.search.toLowerCase();
    result = result.filter(t =>
      t.title.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      t.tags.some(tag => tag.toLowerCase().includes(q))
    );
  }

  if (state.category) result = result.filter(t => t.category === state.category);
  if (state.priority) result = result.filter(t => t.priority === state.priority);

  const priorityOrder = { high: 0, medium: 1, low: 2 };

  result.sort((a, b) => {
    if (state.sort === 'priority') {
      const diff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (diff !== 0) return diff;
    } else if (state.sort === 'dueDate') {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });

  return result;
}

function getDueDateInfo(dueDate) {
  if (!dueDate) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate + 'T00:00:00');
  const diff = Math.round((due - today) / 86400000);

  if (diff < 0)  return { label: `D+${Math.abs(diff)}`, cls: 'overdue' };
  if (diff === 0) return { label: 'D-Day', cls: 'today' };
  if (diff <= 3)  return { label: `D-${diff}`, cls: 'soon' };
  return { label: `D-${diff}`, cls: 'normal' };
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

const PRIORITY_LABELS  = { high: '높음', medium: '중간', low: '낮음' };
const PRIORITY_CLASSES = { high: 'priority-high', medium: 'priority-medium', low: 'priority-low' };

function renderTodoItem(todo) {
  const due = getDueDateInfo(todo.dueDate);
  const dueDateHtml = due
    ? `<span class="due-date ${due.cls}">📅 ${due.label}</span>`
    : '';
  const categoryHtml = todo.category
    ? `<span class="category">${escapeHtml(todo.category)}</span>`
    : '';
  const tagsHtml = todo.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('');

  return `
    <div class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
      <button class="todo-check" data-action="toggle" aria-label="완료 토글">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          ${todo.completed
            ? '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'
            : '<circle cx="12" cy="12" r="10" stroke-width="1.5"/>'
          }
        </svg>
      </button>
      <div class="todo-content">
        <div class="todo-title">${escapeHtml(todo.title)}</div>
        <div class="todo-meta">
          <span class="priority-badge ${PRIORITY_CLASSES[todo.priority]}">${PRIORITY_LABELS[todo.priority]}</span>
          ${categoryHtml}
          ${dueDateHtml}
          ${tagsHtml}
        </div>
      </div>
      <div class="todo-actions">
        <button class="btn-icon" data-action="edit" title="편집">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button class="btn-icon btn-delete" data-action="delete" title="삭제">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </button>
      </div>
    </div>
  `;
}

function render() {
  const filtered = getFiltered();
  const allCount       = state.todos.length;
  const completedCount = state.todos.filter(t => t.completed).length;
  const activeCount    = allCount - completedCount;

  document.getElementById('count-all').textContent       = allCount;
  document.getElementById('count-active').textContent    = activeCount;
  document.getElementById('count-completed').textContent = completedCount;

  const pct = allCount > 0 ? Math.round((completedCount / allCount) * 100) : 0;
  document.getElementById('progress-bar').style.width = `${pct}%`;
  document.getElementById('progress-text').textContent = `${pct}%`;

  const bottomBar = document.getElementById('bottom-bar');
  bottomBar.hidden = completedCount === 0;

  const categories = [...new Set(state.todos.map(t => t.category).filter(Boolean))];
  const categorySelect = document.getElementById('filter-category');
  const selected = categorySelect.value;
  categorySelect.innerHTML =
    '<option value="">전체 카테고리</option>' +
    categories.map(c => `<option value="${escapeHtml(c)}"${selected === c ? ' selected' : ''}>${escapeHtml(c)}</option>`).join('');

  document.getElementById('category-list').innerHTML =
    categories.map(c => `<option value="${escapeHtml(c)}">`).join('');

  const list = document.getElementById('todo-list');
  const empty = document.getElementById('empty-state');

  if (filtered.length === 0) {
    list.innerHTML = '';
    empty.hidden = false;
  } else {
    list.innerHTML = filtered.map(renderTodoItem).join('');
    empty.hidden = true;
  }
}

function openModal(todo = null) {
  state.editingId = todo ? todo.id : null;

  document.getElementById('modal-title').textContent       = todo ? '할일 편집' : '새 할일';
  document.getElementById('modal-submit').textContent      = todo ? '저장' : '추가';
  document.getElementById('input-title').value             = todo ? todo.title : '';
  document.getElementById('input-priority').value          = todo ? todo.priority : 'medium';
  document.getElementById('input-due-date').value          = todo ? (todo.dueDate || '') : '';
  document.getElementById('input-category').value          = todo ? todo.category : '';
  document.getElementById('input-tags').value              = todo ? todo.tags.join(', ') : '';

  document.getElementById('modal-overlay').hidden = false;
  setTimeout(() => document.getElementById('input-title').focus(), 50);
}

function closeModal() {
  state.editingId = null;
  document.getElementById('modal-overlay').hidden = true;
  document.getElementById('todo-form').reset();
}

function handleFormSubmit(e) {
  e.preventDefault();
  const data = {
    title:    document.getElementById('input-title').value,
    priority: document.getElementById('input-priority').value,
    dueDate:  document.getElementById('input-due-date').value,
    category: document.getElementById('input-category').value,
    tags:     document.getElementById('input-tags').value,
  };

  if (!data.title.trim()) return;

  if (state.editingId) {
    updateTodo(state.editingId, data);
  } else {
    addTodo(data);
  }
  closeModal();
}

function bindEvents() {
  document.getElementById('btn-add').addEventListener('click', () => openModal());

  document.getElementById('btn-clear').addEventListener('click', () => {
    if (confirm('완료된 할일을 모두 삭제할까요?')) clearCompleted();
  });

  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-cancel').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });

  document.getElementById('todo-form').addEventListener('submit', handleFormSubmit);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeModal();
    } else if (e.key === 'n' && !e.target.matches('input, select, textarea')) {
      if (document.getElementById('modal-overlay').hidden) openModal();
    }
  });

  document.getElementById('filter-tabs').addEventListener('click', e => {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    state.filter = tab.dataset.filter;
    render();
  });

  document.getElementById('search').addEventListener('input', e => {
    state.search = e.target.value;
    render();
  });

  document.getElementById('filter-category').addEventListener('change', e => {
    state.category = e.target.value;
    render();
  });

  document.getElementById('filter-priority').addEventListener('change', e => {
    state.priority = e.target.value;
    render();
  });

  document.getElementById('sort-by').addEventListener('change', e => {
    state.sort = e.target.value;
    render();
  });

  document.getElementById('todo-list').addEventListener('click', e => {
    const item = e.target.closest('.todo-item');
    if (!item) return;
    const id     = item.dataset.id;
    const action = e.target.closest('[data-action]')?.dataset.action;

    if (action === 'toggle') {
      toggleTodo(id);
    } else if (action === 'edit') {
      const todo = state.todos.find(t => t.id === id);
      if (todo) openModal(todo);
    } else if (action === 'delete') {
      if (confirm('이 할일을 삭제할까요?')) deleteTodo(id);
    }
  });
}

init();
