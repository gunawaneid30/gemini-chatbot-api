// =============================================================
// EduBot — Frontend Script
// Fitur: Persona, Upload Gambar, Export Chat, Memory History
// =============================================================

const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const clearBtn = document.getElementById('clear-btn');
const sendBtn = document.getElementById('send-btn');
const welcomeScreen = document.getElementById('welcome-screen');
const personaSelect = document.getElementById('persona-select');
const imageInput = document.getElementById('image-input');
const imageBtn = document.getElementById('image-btn');
const exportTxtBtn = document.getElementById('export-txt');
const exportPdfBtn = document.getElementById('export-pdf');

// ---- State ----
let conversation = JSON.parse(localStorage.getItem('edubot-history') || '[]');
let currentPersona = localStorage.getItem('edubot-persona') || 'edubot';

// ---- Set persona awal ----
if (personaSelect) personaSelect.value = currentPersona;

function saveHistory() {
  localStorage.setItem('edubot-history', JSON.stringify(conversation));
  localStorage.setItem('edubot-persona', currentPersona);
}

function clearHistory() {
  conversation = [];
  localStorage.removeItem('edubot-history');
}

// =============================================================
// RENDER HISTORY
// =============================================================
function renderHistory() {
  if (conversation.length === 0) return;
  if (welcomeScreen) welcomeScreen.style.display = 'none';
  conversation.forEach(({ role, text }) => {
    appendMessage(role === 'user' ? 'user' : 'bot', text, false);
  });
  scrollToBottom();
}

// =============================================================
// PERSONA CHANGE
// =============================================================
if (personaSelect) {
  personaSelect.addEventListener('change', () => {
    currentPersona = personaSelect.value;
    localStorage.setItem('edubot-persona', currentPersona);
    const selected = personaSelect.options[personaSelect.selectedIndex].text;
    appendSystemMessage(`Persona berganti ke ${selected}`);
  });
}

function appendSystemMessage(text) {
  const div = document.createElement('div');
  div.style.cssText = 'text-align:center;color:#94A3B8;font-size:12px;margin:8px 0;';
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

  if (welcomeScreen) welcomeScreen.style.display = 'none';

  appendMessage('user', userMessage);
  conversation.push({ role: 'user', text: userMessage });
  saveHistory();

  input.value = '';
  autoResize();
  sendBtn.disabled = true;

  const thinkingBubble = appendThinking();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversation, persona: currentPersona }),
    });

    if (!response.ok) throw new Error(`Server error: ${response.statusText}`);
    const data = await response.json();

    if (data && data.result) {
      thinkingBubble.remove();
      appendMessage('bot', data.result);
      conversation.push({ role: 'model', text: data.result });
      saveHistory();
    } else {
      thinkingBubble.remove();
      appendMessage('bot', '⚠️ Maaf, tidak ada respons yang diterima.');
    }
  } catch (error) {
    thinkingBubble.remove();
    appendMessage('bot', `❌ Error: ${error.message}`);
  } finally {
    sendBtn.disabled = false;
    input.focus();
    scrollToBottom();
  }
});

// =============================================================
// UPLOAD GAMBAR
// =============================================================
if (imageBtn) {
  imageBtn.addEventListener('click', () => imageInput.click());
}

if (imageInput) {
  imageInput.addEventListener('change', async () => {
    const file = imageInput.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Hanya file gambar yang didukung (JPG, PNG, GIF, WebP)');
      return;
    }

    if (welcomeScreen) welcomeScreen.style.display = 'none';

    // Tampilkan preview gambar di chat
    appendImagePreview(file);
    const question = input.value.trim() || 'Tolong analisis gambar ini dan jelaskan apa yang kamu lihat.';
    input.value = '';

    const thinkingBubble = appendThinking();
    sendBtn.disabled = true;

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('question', question);
      formData.append('persona', currentPersona);

      const response = await fetch('/api/upload-image', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error(`Server error: ${response.statusText}`);
      const data = await response.json();

      if (data && data.result) {
        thinkingBubble.remove();
        appendMessage('bot', data.result);
        conversation.push({ role: 'user', text: `[Mengirim gambar: ${file.name}] ${question}` });
        conversation.push({ role: 'model', text: data.result });
        saveHistory();
      } else {
        thinkingBubble.remove();
        appendMessage('bot', '⚠️ Gagal menganalisis gambar.');
      }
    } catch (error) {
      thinkingBubble.remove();
      appendMessage('bot', `❌ Error upload gambar: ${error.message}`);
    } finally {
      sendBtn.disabled = false;
      imageInput.value = '';
      scrollToBottom();
    }
  });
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
  bubble.appendChild(img);
  const caption = document.createElement('div');
  caption.style.cssText = 'font-size:12px;margin-top:4px;opacity:0.8;';
  caption.textContent = file.name;
  bubble.appendChild(caption);
  row.appendChild(avatar);
  row.appendChild(bubble);
  chatBox.appendChild(row);
  scrollToBottom();
}

// =============================================================
// EXPORT CHAT
// =============================================================
if (exportTxtBtn) {
  exportTxtBtn.addEventListener('click', exportToTxt);
}

if (exportPdfBtn) {
  exportPdfBtn.addEventListener('click', exportToPdf);
}

function exportToTxt() {
  if (conversation.length === 0) {
    alert('Belum ada percakapan untuk diekspor!');
    return;
  }
  const lines = conversation.map(({ role, text }) => {
    const label = role === 'user' ? '👤 Kamu' : '🤖 Bot';
    return `${label}:\n${text}\n`;
  });
  const content = `=== EduBot Chat History ===\nDiekspor pada: ${new Date().toLocaleString('id-ID')}\n\n` + lines.join('\n---\n\n');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `edubot-chat-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportToPdf() {
  if (conversation.length === 0) {
    alert('Belum ada percakapan untuk diekspor!');
    return;
  }
  const printWindow = window.open('', '_blank');
  const lines = conversation.map(({ role, text }) => {
    const label = role === 'user' ? '👤 Kamu' : '🤖 Bot';
    const bg = role === 'user' ? '#EEF2FF' : '#F8FAFC';
    const cleanText = text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');
    return `<div style="background:${bg};padding:12px 16px;border-radius:10px;margin-bottom:12px;">
      <strong style="color:#4F46E5;">${label}</strong><br><br>${cleanText}
    </div>`;
  }).join('');

  printWindow.document.write(`
    <!DOCTYPE html><html><head>
    <meta charset="UTF-8">
    <title>EduBot Chat History</title>
    <style>body{font-family:Arial,sans-serif;max-width:800px;margin:40px auto;padding:20px;color:#0F172A;}
    h1{color:#4F46E5;} .meta{color:#94A3B8;font-size:13px;margin-bottom:24px;}</style>
    </head><body>
    <h1>🤖 EduBot Chat History</h1>
    <p class="meta">Diekspor pada: ${new Date().toLocaleString('id-ID')}</p>
    ${lines}
    <script>window.onload=()=>{window.print();}<\/script>
    </body></html>
  `);
  printWindow.document.close();
}

// =============================================================
// APPEND MESSAGE
// =============================================================
function appendMessage(sender, text, scroll = true) {
  const row = document.createElement('div');
  row.className = `message-row ${sender}`;
  const avatar = document.createElement('div');
  avatar.className = `avatar ${sender}`;
  avatar.textContent = sender === 'user' ? '👤' : '🤖';
  const bubble = document.createElement('div');
  bubble.className = `bubble ${sender}`;
  bubble.innerHTML = formatMessage(text);
  row.appendChild(avatar);
  row.appendChild(bubble);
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

// =============================================================
// FORMAT MESSAGE
// =============================================================
function formatMessage(text) {
  let safe = text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  safe = safe.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => `<pre><code>${code.trim()}</code></pre>`);
  safe = safe.replace(/`([^`]+)`/g, '<code>$1</code>');
  safe = safe.replace(/^### (.+)$/gm, '<strong style="font-size:15px">$1</strong>');
  safe = safe.replace(/^## (.+)$/gm, '<strong style="font-size:16px">$1</strong>');
  safe = safe.replace(/^# (.+)$/gm, '<strong style="font-size:17px">$1</strong>');
  safe = safe.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  safe = safe.replace(/\*(.+?)\*/g, '<em>$1</em>');
  safe = safe.replace(/^[\*\-] (.+)$/gm, '• $1');
  safe = safe.replace(/\n/g, '<br>');
  return safe;
}

function scrollToBottom() { chatBox.scrollTop = chatBox.scrollHeight; }

// =============================================================
// CLEAR CHAT
// =============================================================
clearBtn.addEventListener('click', () => {
  if (conversation.length === 0) return;
  if (confirm('Mulai percakapan baru? Semua riwayat chat akan dihapus.')) {
    clearHistory();
    chatBox.innerHTML = '';
    const welcome = createWelcomeScreen();
    chatBox.appendChild(welcome);
    setupChips();
  }
});

function createWelcomeScreen() {
  const div = document.createElement('div');
  div.className = 'welcome-screen';
  div.id = 'welcome-screen';
  div.innerHTML = `
    <div class="welcome-emoji">🤖</div>
    <h2 class="welcome-title">Halo! Saya EduBot</h2>
    <p class="welcome-desc">Asisten belajar AI yang siap membantu kamu. Tanyakan apa saja!</p>
    <div class="starter-chips">
      <button class="chip" data-prompt="Apa itu variabel dalam JavaScript?">Apa itu variabel?</button>
      <button class="chip" data-prompt="Bagaimana cara kerja AI?">Cara kerja AI?</button>
      <button class="chip" data-prompt="Jelaskan perbedaan frontend dan backend">Frontend vs Backend?</button>
      <button class="chip" data-prompt="Apa itu Git dan mengapa penting?">Apa itu Git?</button>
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

setupChips();
setupTopics();
renderHistory();
input.focus();