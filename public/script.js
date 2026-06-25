// =============================================================
// EduBot — Script Lengkap
// Fitur: Persona, Upload Gambar, Upload Dokumen, Export,
//        Dark Mode, Copy, Timestamp, Notif Suara,
//        Speech to Text, Text to Speech, Multiple Sessions
// =============================================================

// ---- DOM Elements ----
const form          = document.getElementById('chat-form');
const input         = document.getElementById('user-input');
const chatBox       = document.getElementById('chat-box');
const clearBtn      = document.getElementById('clear-btn');
const sendBtn       = document.getElementById('send-btn');
const personaSelect = document.getElementById('persona-select');
const imageBtn      = document.getElementById('image-btn');
const imageInput    = document.getElementById('image-input');
const docBtn        = document.getElementById('doc-btn');
const docInput      = document.getElementById('doc-input');
const speechBtn     = document.getElementById('speech-btn');
const exportTxtBtn  = document.getElementById('export-txt');
const exportPdfBtn  = document.getElementById('export-pdf');
const themeToggle   = document.getElementById('theme-toggle');
const themeIcon     = document.getElementById('theme-icon');
const themeLabel    = document.getElementById('theme-label');
const newSessionBtn = document.getElementById('new-session-btn');
const sessionList   = document.getElementById('session-list');
const sessionTitle  = document.getElementById('session-title');
const welcomeScreen = document.getElementById('welcome-screen');

// =============================================================
// STATE
// =============================================================
let currentPersona  = localStorage.getItem('edubot-persona') || 'edubot';
let sessions        = JSON.parse(localStorage.getItem('edubot-sessions') || '{}');
let currentSession  = localStorage.getItem('edubot-current-session') || null;
let conversation    = [];
let isRecording     = false;
let recognition     = null;
let isSpeaking      = false;

// Set persona awal
if (personaSelect) personaSelect.value = currentPersona;

// =============================================================
// SESSIONS — Multiple Percakapan
// =============================================================
function generateSessionId() {
  return 'session-' + Date.now();
}

function createNewSession() {
  const id = generateSessionId();
  sessions[id] = {
    id,
    title: 'Percakapan Baru',
    persona: currentPersona,
    conversation: [],
    createdAt: new Date().toLocaleString('id-ID')
  };
  saveAllSessions();
  switchSession(id);
}

function switchSession(id) {
  currentSession = id;
  localStorage.setItem('edubot-current-session', id);
  conversation = sessions[id]?.conversation || [];
  currentPersona = sessions[id]?.persona || 'edubot';
  if (personaSelect) personaSelect.value = currentPersona;

  // Render ulang chat
  chatBox.innerHTML = '';
  if (conversation.length === 0) {
    const welcome = createWelcomeScreen();
    chatBox.appendChild(welcome);
    setupChips();
  } else {
    conversation.forEach(({ role, text }) => {
      appendMessage(role === 'user' ? 'user' : 'bot', text, false, false);
    });
  }

  // Update judul
  if (sessionTitle) sessionTitle.textContent = sessions[id]?.title || 'EduBot';
  scrollToBottom();
  renderSessionList();
}

function saveAllSessions() {
  if (currentSession && sessions[currentSession]) {
    sessions[currentSession].conversation = conversation;
    sessions[currentSession].persona = currentPersona;
  }
  localStorage.setItem('edubot-sessions', JSON.stringify(sessions));
  localStorage.setItem('edubot-current-session', currentSession || '');
}

function updateSessionTitle(text) {
  if (!currentSession || !sessions[currentSession]) return;
  if (sessions[currentSession].title === 'Percakapan Baru') {
    sessions[currentSession].title = text.substring(0, 30) + (text.length > 30 ? '...' : '');
    if (sessionTitle) sessionTitle.textContent = sessions[currentSession].title;
    saveAllSessions();
    renderSessionList();
  }
}

function deleteSession(id) {
  if (!confirm('Hapus percakapan ini?')) return;
  delete sessions[id];
  saveAllSessions();
  const remaining = Object.keys(sessions);
  if (remaining.length === 0) {
    createNewSession();
  } else {
    switchSession(remaining[remaining.length - 1]);
  }
}

function renderSessionList() {
  if (!sessionList) return;
  sessionList.innerHTML = '';
  const ids = Object.keys(sessions).reverse();
  ids.forEach(id => {
    const s = sessions[id];
    const item = document.createElement('div');
    item.className = 'session-item' + (id === currentSession ? ' active' : '');

    const titleEl = document.createElement('span');
    titleEl.className = 'session-item-title';
    titleEl.textContent = s.title || 'Percakapan Baru';
    titleEl.addEventListener('click', () => switchSession(id));

    const delBtn = document.createElement('button');
    delBtn.className = 'session-del-btn';
    delBtn.textContent = '×';
    delBtn.title = 'Hapus percakapan';
    delBtn.addEventListener('click', (e) => { e.stopPropagation(); deleteSession(id); });

    item.appendChild(titleEl);
    item.appendChild(delBtn);
    sessionList.appendChild(item);
  });
}

// Init session saat pertama buka
if (Object.keys(sessions).length === 0) {
  createNewSession();
} else if (currentSession && sessions[currentSession]) {
  switchSession(currentSession);
} else {
  const ids = Object.keys(sessions);
  switchSession(ids[ids.length - 1]);
}

// Tombol percakapan baru
if (newSessionBtn) newSessionBtn.addEventListener('click', createNewSession);

// =============================================================
// DARK MODE
// =============================================================
const savedTheme = localStorage.getItem('edubot-theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
updateThemeButton(savedTheme);

function updateThemeButton(theme) {
  if (themeIcon)  themeIcon.textContent  = theme === 'dark' ? '☀️' : '🌙';
  if (themeLabel) themeLabel.textContent = theme === 'dark' ? 'Light Mode' : 'Dark Mode';
}

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('edubot-theme', next);
    updateThemeButton(next);
  });
}

// =============================================================
// PERSONA CHANGE
// =============================================================
if (personaSelect) {
  personaSelect.addEventListener('change', () => {
    currentPersona = personaSelect.value;
    saveAllSessions();
    const label = personaSelect.options[personaSelect.selectedIndex].text;
    appendSystemMessage(`Persona berganti ke ${label}`);
  });
}

function appendSystemMessage(text) {
  const div = document.createElement('div');
  div.className = 'system-message';
  div.textContent = `— ${text} —`;
  chatBox.appendChild(div);
  scrollToBottom();
}

// =============================================================
// FORM SUBMIT — Kirim pesan teks
// =============================================================
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const userMessage = input.value.trim();
  if (!userMessage) return;

  hideWelcome();
  updateSessionTitle(userMessage);

  appendMessage('user', userMessage);
  conversation.push({ role: 'user', text: userMessage });
  saveAllSessions();

  input.value = '';
  autoResize();
  setLoading(true);
  const thinkingBubble = appendThinking();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversation, persona: currentPersona }),
    });
    if (!response.ok) throw new Error(`Server error: ${response.statusText}`);
    const data = await response.json();

    if (data?.result) {
      thinkingBubble.remove();
      appendMessage('bot', data.result);
      conversation.push({ role: 'model', text: data.result });
      saveAllSessions();
      playNotification();
    } else {
      thinkingBubble.remove();
      appendMessage('bot', '⚠️ Maaf, tidak ada respons yang diterima.');
    }
  } catch (error) {
    thinkingBubble.remove();
    appendMessage('bot', `❌ Error: ${error.message}`);
  } finally {
    setLoading(false);
    input.focus();
    scrollToBottom();
  }
});

// =============================================================
// UPLOAD GAMBAR
// =============================================================
if (imageBtn) imageBtn.addEventListener('click', () => imageInput.click());
if (imageInput) {
  imageInput.addEventListener('change', async () => {
    const file = imageInput.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { alert('Hanya file gambar!'); return; }

    hideWelcome();
    appendImagePreview(file);
    const question = input.value.trim() || 'Tolong analisis gambar ini dan jelaskan apa yang kamu lihat.';
    input.value = '';

    setLoading(true);
    const thinkingBubble = appendThinking();

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('question', question);
      formData.append('persona', currentPersona);

      const response = await fetch('/api/upload-image', { method: 'POST', body: formData });
      if (!response.ok) throw new Error(`Server error: ${response.statusText}`);
      const data = await response.json();

      if (data?.result) {
        thinkingBubble.remove();
        appendMessage('bot', data.result);
        conversation.push({ role: 'user', text: `[Gambar: ${file.name}] ${question}` });
        conversation.push({ role: 'model', text: data.result });
        saveAllSessions();
        playNotification();
      } else {
        thinkingBubble.remove();
        appendMessage('bot', '⚠️ Gagal menganalisis gambar.');
      }
    } catch (error) {
      thinkingBubble.remove();
      appendMessage('bot', `❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
      imageInput.value = '';
      scrollToBottom();
    }
  });
}

// =============================================================
// UPLOAD DOKUMEN
// =============================================================
if (docBtn) docBtn.addEventListener('click', () => docInput.click());
if (docInput) {
  docInput.addEventListener('change', async () => {
    const file = docInput.files[0];
    if (!file) return;

    hideWelcome();
    appendSystemMessage(`Mengupload dokumen: ${file.name}`);
    const question = input.value.trim() || 'Tolong baca dan rangkum isi dokumen ini secara lengkap.';
    input.value = '';

    setLoading(true);
    const thinkingBubble = appendThinking();

    try {
      const formData = new FormData();
      formData.append('document', file);
      formData.append('question', question);
      formData.append('persona', currentPersona);

      const response = await fetch('/api/upload-document', { method: 'POST', body: formData });
      if (!response.ok) throw new Error(`Server error: ${response.statusText}`);
      const data = await response.json();

      if (data?.result) {
        thinkingBubble.remove();
        appendMessage('bot', data.result);
        conversation.push({ role: 'user', text: `[Dokumen: ${file.name}] ${question}` });
        conversation.push({ role: 'model', text: data.result });
        saveAllSessions();
        playNotification();
      } else {
        thinkingBubble.remove();
        appendMessage('bot', '⚠️ Gagal membaca dokumen.');
      }
    } catch (error) {
      thinkingBubble.remove();
      appendMessage('bot', `❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
      docInput.value = '';
      scrollToBottom();
    }
  });
}

// =============================================================
// SPEECH TO TEXT (Bicara ke mikrofon)
// =============================================================
if (speechBtn) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      input.value = transcript;
      autoResize();
      stopRecording();
    };

    recognition.onerror = () => stopRecording();
    recognition.onend = () => stopRecording();

    speechBtn.addEventListener('click', () => {
      if (isRecording) {
        recognition.stop();
        stopRecording();
      } else {
        recognition.start();
        startRecording();
      }
    });
  } else {
    speechBtn.title = 'Browser tidak mendukung Speech Recognition';
    speechBtn.style.opacity = '0.4';
  }
}

function startRecording() {
  isRecording = true;
  speechBtn.textContent = '🔴';
  speechBtn.title = 'Klik untuk berhenti merekam';
  speechBtn.classList.add('recording');
}

function stopRecording() {
  isRecording = false;
  speechBtn.textContent = '🎤';
  speechBtn.title = 'Bicara ke mikrofon';
  speechBtn.classList.remove('recording');
}

// =============================================================
// TEXT TO SPEECH (Bot berbicara)
// =============================================================
function speakText(text) {
  if (!window.speechSynthesis) return;
  if (isSpeaking) { window.speechSynthesis.cancel(); isSpeaking = false; return; }
  const clean = text.replace(/[#*`>\-]/g, '').replace(/\n/g, ' ').substring(0, 500);
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = 'id-ID';
  utterance.rate = 0.9;
  utterance.pitch = 1;
  utterance.onend = () => { isSpeaking = false; };
  isSpeaking = true;
  window.speechSynthesis.speak(utterance);
}

// =============================================================
// NOTIFIKASI SUARA
// =============================================================
function playNotification() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.frequency.setValueAtTime(520, ctx.currentTime);
    oscillator.frequency.setValueAtTime(660, ctx.currentTime + 0.1);
    gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.3);
  } catch (e) {}
}

// =============================================================
// EXPORT CHAT
// =============================================================
if (exportTxtBtn) exportTxtBtn.addEventListener('click', exportToTxt);
if (exportPdfBtn) exportPdfBtn.addEventListener('click', exportToPdf);

function exportToTxt() {
  if (conversation.length === 0) { alert('Belum ada percakapan!'); return; }
  const title = sessions[currentSession]?.title || 'EduBot Chat';
  const lines = conversation.map(({ role, text }) =>
    `${role === 'user' ? '👤 Kamu' : '🤖 Bot'}:\n${text}`
  ).join('\n\n---\n\n');
  const content = `=== ${title} ===\nDiekspor: ${new Date().toLocaleString('id-ID')}\n\n${lines}`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `edubot-${Date.now()}.txt`;
  a.click();
}

function exportToPdf() {
  if (conversation.length === 0) { alert('Belum ada percakapan!'); return; }
  const title = sessions[currentSession]?.title || 'EduBot Chat';
  const printWindow = window.open('', '_blank');
  const lines = conversation.map(({ role, text }) => {
    const label = role === 'user' ? '👤 Kamu' : '🤖 Bot';
    const bg = role === 'user' ? '#EEF2FF' : '#F8FAFC';
    const clean = text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');
    return `<div style="background:${bg};padding:12px 16px;border-radius:10px;margin-bottom:12px;">
      <strong style="color:#4F46E5;">${label}</strong><br><br>${clean}</div>`;
  }).join('');
  printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
    <title>${title}</title>
    <style>body{font-family:Arial,sans-serif;max-width:800px;margin:40px auto;padding:20px;}
    h1{color:#4F46E5;}.meta{color:#94A3B8;font-size:13px;margin-bottom:24px;}</style>
    </head><body><h1>🤖 ${title}</h1>
    <p class="meta">Diekspor: ${new Date().toLocaleString('id-ID')}</p>
    ${lines}<script>window.onload=()=>{window.print();}<\/script></body></html>`);
  printWindow.document.close();
}

// =============================================================
// CLEAR CHAT
// =============================================================
clearBtn.addEventListener('click', () => {
  if (conversation.length === 0) return;
  if (!confirm('Reset percakapan ini?')) return;
  conversation = [];
  if (currentSession && sessions[currentSession]) {
    sessions[currentSession].conversation = [];
    sessions[currentSession].title = 'Percakapan Baru';
    saveAllSessions();
  }
  chatBox.innerHTML = '';
  const welcome = createWelcomeScreen();
  chatBox.appendChild(welcome);
  setupChips();
  if (sessionTitle) sessionTitle.textContent = 'EduBot';
  renderSessionList();
});

// =============================================================
// APPEND MESSAGE — dengan Copy & TTS button
// =============================================================
function appendMessage(sender, text, scroll = true, animate = true) {
  const row = document.createElement('div');
  row.className = `message-row ${sender}`;
  if (animate) row.style.animation = 'fadeSlideIn 0.25s ease forwards';

  const avatar = document.createElement('div');
  avatar.className = `avatar ${sender}`;
  avatar.textContent = sender === 'user' ? '👤' : '🤖';

  const wrapper = document.createElement('div');
  wrapper.className = 'bubble-wrapper';

  const bubble = document.createElement('div');
  bubble.className = `bubble ${sender}`;
  bubble.innerHTML = formatMessage(text);

  // Timestamp
  const ts = document.createElement('div');
  ts.className = 'timestamp';
  ts.textContent = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

  // Action buttons (hanya untuk bot)
  if (sender === 'bot') {
    const actions = document.createElement('div');
    actions.className = 'bubble-actions';

    // Copy button
    const copyBtn = document.createElement('button');
    copyBtn.className = 'action-btn';
    copyBtn.title = 'Salin teks';
    copyBtn.textContent = '📋';
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(text).then(() => {
        copyBtn.textContent = '✅';
        setTimeout(() => { copyBtn.textContent = '📋'; }, 2000);
      });
    });

    // TTS button
    const ttsBtn = document.createElement('button');
    ttsBtn.className = 'action-btn';
    ttsBtn.title = 'Dengarkan jawaban';
    ttsBtn.textContent = '🔊';
    ttsBtn.addEventListener('click', () => {
      speakText(text);
      ttsBtn.textContent = isSpeaking ? '⏹️' : '🔊';
      setTimeout(() => { ttsBtn.textContent = '🔊'; }, 3000);
    });

    actions.appendChild(copyBtn);
    actions.appendChild(ttsBtn);
    wrapper.appendChild(bubble);
    wrapper.appendChild(actions);
  } else {
    wrapper.appendChild(bubble);
  }

  wrapper.appendChild(ts);
  row.appendChild(avatar);
  row.appendChild(wrapper);
  chatBox.appendChild(row);

  if (scroll) scrollToBottom();
  return row;
}

function appendThinking() {
  const row = document.createElement('div');
  row.className = 'message-row bot';
  const avatar = document.createElement('div');
  avatar.className = 'avatar bot';
  avatar.textContent = '🤖';
  const bubble = document.createElement('div');
  bubble.className = 'bubble bot thinking';
  bubble.innerHTML = `<span style="color:#64748B;font-size:13px;">Sedang mengetik</span>
    <div class="thinking-dots"><span></span><span></span><span></span></div>`;
  row.appendChild(avatar);
  row.appendChild(bubble);
  chatBox.appendChild(row);
  scrollToBottom();
  return row;
}

function appendImagePreview(file) {
  const row = document.createElement('div');
  row.className = 'message-row user';
  const avatar = document.createElement('div');
  avatar.className = 'avatar user';
  avatar.textContent = '👤';
  const bubble = document.createElement('div');
  bubble.className = 'bubble user';
  const img = document.createElement('img');
  img.src = URL.createObjectURL(file);
  img.style.cssText = 'max-width:200px;max-height:200px;border-radius:8px;display:block;';
  const cap = document.createElement('div');
  cap.style.cssText = 'font-size:12px;margin-top:4px;opacity:0.8;';
  cap.textContent = file.name;
  bubble.appendChild(img);
  bubble.appendChild(cap);
  row.appendChild(avatar);
  row.appendChild(bubble);
  chatBox.appendChild(row);
  scrollToBottom();
}

// =============================================================
// FORMAT MESSAGE
// =============================================================
function formatMessage(text) {
  let s = text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  s = s.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, l, c) => `<pre><code>${c.trim()}</code></pre>`);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/^### (.+)$/gm, '<strong style="font-size:15px;display:block;margin:6px 0">$1</strong>');
  s = s.replace(/^## (.+)$/gm,  '<strong style="font-size:16px;display:block;margin:8px 0">$1</strong>');
  s = s.replace(/^# (.+)$/gm,   '<strong style="font-size:17px;display:block;margin:10px 0">$1</strong>');
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*(.+?)\*/g, '<em>$1</em>');
  s = s.replace(/^[\*\-] (.+)$/gm, '<div style="padding-left:12px">• $1</div>');
  s = s.replace(/\n/g, '<br>');
  return s;
}

// =============================================================
// HELPERS
// =============================================================
function scrollToBottom() { chatBox.scrollTop = chatBox.scrollHeight; }
function hideWelcome() { const w = document.getElementById('welcome-screen'); if (w) w.style.display = 'none'; }
function setLoading(val) { sendBtn.disabled = val; }

function createWelcomeScreen() {
  const div = document.createElement('div');
  div.className = 'welcome-screen';
  div.id = 'welcome-screen';
  div.innerHTML = `
    <div class="welcome-emoji">🤖</div>
    <h2 class="welcome-title">Halo! Saya EduBot</h2>
    <p class="welcome-desc">Asisten belajar AI. Pilih persona, upload gambar/dokumen, atau langsung chat!</p>
    <div class="starter-chips">
      <button class="chip" data-prompt="Apa itu variabel dalam JavaScript?">Apa itu variabel?</button>
      <button class="chip" data-prompt="Bagaimana cara kerja AI?">Cara kerja AI?</button>
      <button class="chip" data-prompt="Jelaskan perbedaan frontend dan backend">Frontend vs Backend?</button>
      <button class="chip" data-prompt="Apa itu Git?">Apa itu Git?</button>
    </div>`;
  return div;
}

function setupChips() {
  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      input.value = chip.dataset.prompt;
      form.dispatchEvent(new Event('submit'));
    });
  });
}

function setupTopics() {
  document.querySelectorAll('.topic-item').forEach(topic => {
    topic.addEventListener('click', () => {
      input.value = topic.dataset.prompt;
      form.dispatchEvent(new Event('submit'));
    });
  });
}

function autoResize() {
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 140) + 'px';
}

input.addEventListener('input', autoResize);
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    form.dispatchEvent(new Event('submit'));
  }
});

setupTopics();
input.focus();
