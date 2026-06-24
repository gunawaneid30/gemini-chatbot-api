// =============================================================
// EduBot — Frontend Script dengan Memory History Chat
// =============================================================

const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const clearBtn = document.getElementById('clear-btn');
const sendBtn = document.getElementById('send-btn');
const welcomeScreen = document.getElementById('welcome-screen');

// =============================================================
// MEMORY — Load history dari localStorage saat pertama buka
// =============================================================
let conversation = JSON.parse(localStorage.getItem('edubot-history') || '[]');

function saveHistory() {
  localStorage.setItem('edubot-history', JSON.stringify(conversation));
}

function clearHistory() {
  conversation = [];
  localStorage.removeItem('edubot-history');
}

// =============================================================
// RENDER HISTORY — Tampilkan ulang chat saat reload
// =============================================================
function renderHistory() {
  if (conversation.length === 0) return;

  if (welcomeScreen) welcomeScreen.style.display = 'none';

  conversation.forEach(({ role, text }) => {
    const sender = role === 'user' ? 'user' : 'bot';
    appendMessage(sender, text, false);
  });

  scrollToBottom();
}

// =============================================================
// FORM SUBMIT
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
      body: JSON.stringify({ conversation }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => null);
      throw new Error(errData?.error || `Server error: ${response.statusText}`);
    }

    const data = await response.json();

    if (data && data.result) {
      thinkingBubble.remove();
      appendMessage('bot', data.result);

      // Simpan jawaban AI ke history
      conversation.push({ role: 'model', text: data.result });
      saveHistory();
    } else {
      thinkingBubble.remove();
      appendMessage('bot', '⚠️ Maaf, tidak ada respons yang diterima.');
    }

  } catch (error) {
    console.error('Error:', error);
    thinkingBubble.remove();
    appendMessage('bot', `❌ Gagal mendapatkan respons dari server: ${error.message}`);
  } finally {
    sendBtn.disabled = false;
    input.focus();
    scrollToBottom();
  }
});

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

// =============================================================
// APPEND THINKING
// =============================================================
function appendThinking() {
  const row = document.createElement('div');
  row.className = 'message-row bot';

  const avatar = document.createElement('div');
  avatar.className = 'avatar bot';
  avatar.textContent = '🤖';

  const bubble = document.createElement('div');
  bubble.className = 'bubble bot thinking';
  bubble.innerHTML = `
    <span style="color:#64748B;font-size:13px;">EduBot sedang mengetik</span>
    <div class="thinking-dots">
      <span></span><span></span><span></span>
    </div>
  `;

  row.appendChild(avatar);
  row.appendChild(bubble);
  chatBox.appendChild(row);

  scrollToBottom();
  return row;
}

// =============================================================
// FORMAT MESSAGE — Render markdown
// =============================================================
function formatMessage(text) {
  let safe = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  safe = safe.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    return `<pre><code>${code.trim()}</code></pre>`;
  });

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

// =============================================================
// SCROLL TO BOTTOM
// =============================================================
function scrollToBottom() {
  chatBox.scrollTop = chatBox.scrollHeight;
}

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

// =============================================================
// WELCOME SCREEN
// =============================================================
function createWelcomeScreen() {
  const div = document.createElement('div');
  div.className = 'welcome-screen';
  div.id = 'welcome-screen';
  div.innerHTML = `
    <div class="welcome-emoji">🤖</div>
    <h2 class="welcome-title">Halo! Saya EduBot</h2>
    <p class="welcome-desc">
      Asisten belajar AI yang siap membantu kamu memahami konsep pemrograman,
      matematika, dan sains. Tanyakan apa saja!
    </p>
    <div class="starter-chips">
      <button class="chip" data-prompt="Apa itu variabel dalam JavaScript?">Apa itu variabel?</button>
      <button class="chip" data-prompt="Bagaimana cara kerja AI dan machine learning?">Cara kerja AI?</button>
      <button class="chip" data-prompt="Jelaskan perbedaan frontend dan backend">Frontend vs Backend?</button>
      <button class="chip" data-prompt="Apa itu Git dan mengapa penting?">Apa itu Git?</button>
    </div>
  `;
  return div;
}

// =============================================================
// CHIP & TOPIC
// =============================================================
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

// =============================================================
// TEXTAREA AUTO-RESIZE
// =============================================================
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

// =============================================================
// INIT — Jalankan saat halaman pertama dibuka
// =============================================================
setupChips();
setupTopics();
renderHistory(); // <- Tampilkan history yang tersimpan
input.focus();