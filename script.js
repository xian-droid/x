const STORAGE_KEY = 'mi-espacio-universitario-v1';
const DEFAULT_CANVAS = 'https://canvas.instructure.com/';
const PBKDF2_ITERATIONS = 310000;
const emptyState = () => ({ tasks: [], notes: [], selectedNote: null, canvasUrl: DEFAULT_CANVAS, vault: null });
let state = emptyState();
let vaultKey = null;
let vaultEntries = [];
let toastTimer;
let saveTimer;

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (saved && typeof saved === 'object') state = { ...emptyState(), ...saved };
} catch { state = emptyState(); }

const $ = (selector, root = document) => root.querySelector(selector);
const makeId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const escapeText = (value) => String(value ?? '');
function persist(message = 'Guardado en este dispositivo.') {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const status = $('#save-status');
    if (status) status.textContent = message;
  } catch {
    showToast('No se pudo guardar. Revisa el espacio disponible del navegador.');
  }
}
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function setCanvasLinks(url) {
  const safe = /^https:\/\//i.test(url) ? url : DEFAULT_CANVAS;
  $('#canvas-top').href = safe;
  $('#canvas-card').href = safe;
}
function setToday() {
  const now = new Date();
  $('#today-label').textContent = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
}
function formatDate(value) {
  if (!value) return 'Sin fecha';
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short' }).format(new Date(year, month - 1, day));
}
function updateCounts() {
  $('#pending-count').textContent = state.tasks.filter((task) => !task.done).length;
  $('#notes-count').textContent = state.notes.length;
}
function renderTasks() {
  const list = $('#task-list');
  list.replaceChildren();
  const tasks = [...state.tasks].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  $('#task-empty').classList.toggle('show', tasks.length === 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  tasks.forEach((task) => {
    const row = document.createElement('div'); row.className = `task-item${task.done ? ' done' : ''}`;
    const check = document.createElement('button'); check.className = 'task-check'; check.type = 'button'; check.textContent = task.done ? '✓' : ''; check.setAttribute('aria-label', task.done ? 'Marcar pendiente' : 'Marcar completada');
    check.addEventListener('click', () => { task.done = !task.done; persist(); renderTasks(); updateCounts(); });
    const copy = document.createElement('div'); copy.className = 'task-copy';
    const title = document.createElement('strong'); title.textContent = escapeText(task.title);
    const meta = document.createElement('div'); meta.className = 'task-meta';
    const type = document.createElement('span'); type.className = 'task-type'; type.textContent = escapeText(task.type || 'Tarea');
    const due = document.createElement('span'); due.textContent = formatDate(task.date);
    if (!task.done && task.date && new Date(`${task.date}T00:00:00`) < today) due.classList.add('overdue');
    meta.append(type, due); copy.append(title, meta);
    const remove = document.createElement('button'); remove.className = 'delete-task'; remove.type = 'button'; remove.textContent = '×'; remove.setAttribute('aria-label', `Eliminar ${task.title}`);
    remove.addEventListener('click', () => { state.tasks = state.tasks.filter((item) => item.id !== task.id); persist(); renderTasks(); updateCounts(); });
    row.append(check, copy, remove); list.append(row);
  });
}
function renderNotes() {
  const list = $('#note-list'); list.replaceChildren();
  const notes = [...state.notes].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  notes.forEach((note) => {
    const button = document.createElement('button'); button.className = `note-item${note.id === state.selectedNote ? ' selected' : ''}`; button.type = 'button'; button.textContent = note.title || 'Apunte sin título';
    button.addEventListener('click', () => { state.selectedNote = note.id; renderNotes(); renderNoteEditor(); }); list.append(button);
  });
  updateCounts();
}
function renderNoteEditor() {
  const editor = $('#note-editor'); editor.replaceChildren();
  const note = state.notes.find((item) => item.id === state.selectedNote);
  if (!note) { const hint = document.createElement('p'); hint.className = 'editor-hint'; hint.textContent = 'Elige un apunte o crea uno nuevo para empezar.'; editor.append(hint); return; }
  const title = document.createElement('input'); title.className = 'note-title'; title.maxLength = 100; title.value = note.title; title.setAttribute('aria-label', 'Título del apunte'); title.placeholder = 'Título del apunte';
  const body = document.createElement('textarea'); body.className = 'note-body'; body.maxLength = 50000; body.value = note.body || ''; body.setAttribute('aria-label', 'Contenido del apunte'); body.placeholder = 'Escribe aquí tus apuntes de clase…';
  const tools = document.createElement('div'); tools.className = 'note-tools'; const saved = document.createElement('span'); saved.textContent = 'Se guarda automáticamente';
  const remove = document.createElement('button'); remove.className = 'delete-note'; remove.type = 'button'; remove.textContent = 'Eliminar apunte';
  const save = () => { note.title = title.value.trim() || 'Apunte sin título'; note.body = body.value; note.updatedAt = new Date().toISOString(); clearTimeout(saveTimer); saveTimer = setTimeout(() => { persist(); renderNotes(); }, 280); };
  title.addEventListener('input', save); body.addEventListener('input', save);
  remove.addEventListener('click', () => { state.notes = state.notes.filter((item) => item.id !== note.id); state.selectedNote = state.notes[0]?.id || null; persist(); renderNotes(); renderNoteEditor(); showToast('Apunte eliminado.'); });
  tools.append(saved, remove); editor.append(title, body, tools);
}
$('#task-form').addEventListener('submit', (event) => {
  event.preventDefault(); const data = new FormData(event.currentTarget);
  state.tasks.push({ id: makeId(), title: String(data.get('title')).trim(), type: String(data.get('type')), date: String(data.get('date')), done: false });
  persist('Recordatorio guardado.'); event.currentTarget.reset(); renderTasks(); updateCounts(); showToast('Recordatorio agregado.');
});
$('#new-note').addEventListener('click', () => {
  const note = { id: makeId(), title: 'Apunte nuevo', body: '', updatedAt: new Date().toISOString() };
  state.notes.push(note); state.selectedNote = note.id; persist(); renderNotes(); renderNoteEditor(); $('#note-editor .note-title')?.focus();
});

// Backup includes notes, reminders, settings, and only the already-encrypted vault payload.
function exportBackup() {
  const payload = { app: 'mi-espacio', version: 1, exportedAt: new Date().toISOString(), data: state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `mi-espacio-copia-${new Date().toISOString().slice(0, 10)}.json`; link.click(); URL.revokeObjectURL(url);
  showToast('Copia descargada. Impórtala en el otro dispositivo.');
}
$('#export-button').addEventListener('click', exportBackup);
$('#export-inline').addEventListener('click', exportBackup);
$('#import-button').addEventListener('click', () => $('#import-file').click());
$('#import-file').addEventListener('change', async (event) => {
  const file = event.target.files?.[0]; if (!file) return;
  try {
    const backup = JSON.parse(await file.text());
    if (backup.app !== 'mi-espacio' || !backup.data || !Array.isArray(backup.data.tasks) || !Array.isArray(backup.data.notes)) throw new Error('invalid');
    if (!confirm('Importar esta copia reemplazará los datos guardados en este navegador. ¿Continuar?')) return;
    state = { ...emptyState(), ...backup.data }; vaultKey = null; vaultEntries = [];
    persist('Copia importada.'); renderAll(); renderVault(); showToast('Copia importada correctamente.');
  } catch { showToast('No pude leer esa copia. Selecciona un archivo JSON de Mi espacio.'); }
  finally { event.target.value = ''; }
});

// Canvas login is configurable because each university has its own Canvas address.
$('#canvas-top').addEventListener('contextmenu', (event) => { event.preventDefault(); configureCanvas(); });
$('#canvas-card').addEventListener('contextmenu', (event) => { event.preventDefault(); configureCanvas(); });
function configureCanvas() {
  const value = prompt('Pega la dirección de inicio de sesión de Canvas de tu universidad (debe comenzar con https://):', state.canvasUrl || DEFAULT_CANVAS);
  if (!value) return;
  try { const url = new URL(value.trim()); if (url.protocol !== 'https:') throw new Error(); state.canvasUrl = url.href; persist('Acceso a Canvas actualizado.'); setCanvasLinks(state.canvasUrl); showToast('Enlaces a Canvas actualizados.'); }
  catch { showToast('Usa una dirección válida que comience con https://'); }
}
// Double-click the Canvas shortcut to configure the university-specific login URL.
$('#canvas-top').addEventListener('dblclick', configureCanvas);
$('#canvas-card').addEventListener('dblclick', configureCanvas);

function bytesToBase64(bytes) { let binary = ''; bytes.forEach((byte) => { binary += String.fromCharCode(byte); }); return btoa(binary); }
function base64ToBytes(text) { return Uint8Array.from(atob(text), (char) => char.charCodeAt(0)); }
async function deriveKey(password, salt, iterations = PBKDF2_ITERATIONS) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function encryptEntries(entries, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)); const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt); const plain = new TextEncoder().encode(JSON.stringify(entries));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
  return { salt: bytesToBase64(salt), iv: bytesToBase64(iv), ciphertext: bytesToBase64(new Uint8Array(encrypted)), iterations: PBKDF2_ITERATIONS };
}
async function decryptEntries(record, password) {
  const salt = base64ToBytes(record.salt); const iv = base64ToBytes(record.iv);
  const key = await deriveKey(password, salt, record.iterations || PBKDF2_ITERATIONS);
  const bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, base64ToBytes(record.ciphertext));
  return { key, entries: JSON.parse(new TextDecoder().decode(bytes)) };
}
function renderVault() {
  const root = $('#vault-content'); root.replaceChildren();
  if (!globalThis.crypto?.subtle) { const msg = document.createElement('p'); msg.className = 'security-note'; msg.textContent = 'El cifrado necesita un contexto seguro. Abre la página con HTTPS o desde http://localhost (no directamente como archivo).'; root.append(msg); return; }
  if (!state.vault || !vaultKey) {
    const form = document.createElement('form'); form.className = 'vault-gate';
    const message = document.createElement('p'); message.textContent = state.vault ? 'La bóveda está bloqueada. Ingresa tu contraseña maestra para desbloquearla.' : 'Crea una contraseña maestra para proteger tus accesos. Usa al menos 10 caracteres y guárdala en un lugar seguro.';
    const input = document.createElement('input'); input.type = 'password'; input.autocomplete = 'current-password'; input.minLength = 10; input.required = true; input.placeholder = state.vault ? 'Contraseña maestra' : 'Crea una contraseña maestra (10+ caracteres)'; input.setAttribute('aria-label', 'Contraseña maestra');
    const button = document.createElement('button'); button.className = 'small-primary'; button.type = 'submit'; button.textContent = state.vault ? 'Desbloquear bóveda' : 'Crear bóveda cifrada';
    form.append(message, input, button);
    form.addEventListener('submit', async (event) => {
      event.preventDefault(); const password = input.value;
      try {
        if (state.vault) { const result = await decryptEntries(state.vault, password); vaultKey = result.key; vaultEntries = result.entries; }
        else { if (password.length < 10) { showToast('La contraseña maestra debe tener al menos 10 caracteres.'); return; } vaultKey = await deriveKey(password, crypto.getRandomValues(new Uint8Array(16))); vaultEntries = []; state.vault = await encryptEntries(vaultEntries, password); persist('Bóveda cifrada creada.'); }
        input.value = ''; renderVault(); showToast(state.vault ? 'Bóveda desbloqueada.' : 'Bóveda lista.');
      } catch { showToast('No se pudo desbloquear. Revisa la contraseña maestra.'); }
    }); root.append(form); return;
  }
  const list = document.createElement('div'); list.className = 'vault-list';
  if (!vaultEntries.length) { const empty = document.createElement('p'); empty.className = 'security-note'; empty.textContent = 'Aún no guardas accesos. Agrégalos en el formulario de abajo.'; list.append(empty); }
  vaultEntries.forEach((entry) => {
    const card = document.createElement('article'); card.className = 'credential-card';
    const service = document.createElement('strong'); service.textContent = entry.service;
    const user = document.createElement('p'); user.className = 'credential-user'; user.textContent = entry.username || 'Sin usuario';
    const actions = document.createElement('div'); actions.className = 'credential-actions';
    const copyUser = document.createElement('button'); copyUser.type = 'button'; copyUser.textContent = 'Copiar usuario'; copyUser.addEventListener('click', () => copySecret(entry.username || ''));
    const copyPass = document.createElement('button'); copyPass.type = 'button'; copyPass.textContent = 'Copiar contraseña'; copyPass.addEventListener('click', () => copySecret(entry.password || ''));
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'credential-delete'; remove.textContent = 'Eliminar'; remove.addEventListener('click', async () => { if (!confirm(`¿Eliminar el acceso de ${entry.service}?`)) return; vaultEntries = vaultEntries.filter((item) => item.id !== entry.id); await saveVault(); renderVault(); });
    actions.append(copyUser, copyPass, remove); card.append(service, user, actions); list.append(card);
  });
  const add = document.createElement('form'); add.className = 'vault-add-form';
  const service = makeInput('Sitio o servicio', 'text', true); const username = makeInput('Usuario o correo', 'text', false); const password = makeInput('Contraseña', 'password', true);
  const submit = document.createElement('button'); submit.className = 'small-primary'; submit.type = 'submit'; submit.textContent = 'Guardar acceso';
  add.append(service, username, password, submit);
  add.addEventListener('submit', async (event) => { event.preventDefault(); vaultEntries.push({ id: makeId(), service: service.value.trim(), username: username.value.trim(), password: password.value }); await saveVault(); renderVault(); showToast('Acceso guardado cifrado.'); });
  const lock = document.createElement('button'); lock.className = 'text-button'; lock.type = 'button'; lock.textContent = '▣  Bloquear bóveda'; lock.addEventListener('click', () => { vaultKey = null; vaultEntries = []; renderVault(); });
  root.append(list, add, lock);
}
function makeInput(placeholder, type, required) { const input = document.createElement('input'); input.placeholder = placeholder; input.type = type; input.required = required; input.autocomplete = 'off'; input.setAttribute('aria-label', placeholder); return input; }
async function saveVault() {
  if (!vaultKey) return;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, vaultKey, new TextEncoder().encode(JSON.stringify(vaultEntries)));
  state.vault = { ...state.vault, iv: bytesToBase64(iv), ciphertext: bytesToBase64(new Uint8Array(encrypted)) };
  persist('Bóveda cifrada guardada.');
}
async function copySecret(value) {
  try { await navigator.clipboard.writeText(value); showToast('Copiado. El portapapeles puede conservarlo temporalmente.'); }
  catch { showToast('No se pudo copiar. Revisa los permisos del navegador.'); }
}
function renderAll() { renderTasks(); renderNotes(); renderNoteEditor(); updateCounts(); setCanvasLinks(state.canvasUrl || DEFAULT_CANVAS); }
const menuButton = $('#mobile-menu');
menuButton.addEventListener('click', () => { const open = menuButton.getAttribute('aria-expanded') === 'true'; menuButton.setAttribute('aria-expanded', String(!open)); $('#sidebar').classList.toggle('open', !open); });
$('#sidebar').querySelectorAll('.nav-link').forEach((link) => link.addEventListener('click', () => { $('#sidebar').classList.remove('open'); menuButton.setAttribute('aria-expanded', 'false'); }));
setToday(); renderAll(); renderVault();
