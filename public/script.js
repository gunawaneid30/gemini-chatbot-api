// =============================================================
// EduBot — Frontend Script
// Menghubungkan UI dengan backend /api/chat (Gemini AI)
// =============================================================

// ---- DOM Elements ----
const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const clearBtn = document.getElementById('clear-btn');
const sendBtn = document.getElementById('send-btn');
const welcomeScreen = document.getElementById('welcome-screen');

// ---- State: Riwayat percakapan (multi-turn) ----
let conversation = [];

// =============================================================
// FORM SUBMIT — Kirim pesan pengguna
// =============================================================
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // Sembunyikan welcome screen saat pertama kali chat
  if (welcomeScreen) welcomeScreen.style.display = 'none';

  // Tambahkan pesan user ke UI & riwayat
  appendMessage('user', userMessage);
  conversation.push({ role: 'user', text: userMessage });
  input.value = '';
  autoResize();

  // Disable tombol kirim selama menunggu respons
  sendBtn.disabled = true;

  // Tampilkan indikator "sedang mengetik..."
  const thinkingBubble = appendThinking();

  try {
    // Kirim percakapan ke backend /api/chat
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
      // Hapus "thinking" lalu tampilkan jawaban AI
      thinkingBubble.remove();
      appendMessage('bot', data.result);

      // Simpan jawaban AI ke riwayat percakapan
      conversation.push({ role: 'model', text: data.result });
    } else {
      thinkingBubble.remove();
      appendMessage('bot', '⚠️ Maaf, tidak ada respons yang diterima.');
    }

  } catch (error) {
    console.error('Error fetching response:', error);
    thinkingBubble.remove();
    appendMessage('bot', `❌ Gagal mendapatkan respons dari server: ${error.message}`);
  } finally {
    sendBtn.disabled = false;
    input.focus();
    scrollToBottom();
  }
});

// =============================================================
// APPEND MESSAGE — Tambah bubble pesan ke chat box
// =============================================================
function appendMessage(sender, text) {
  const row = document.createElement('div');
  row.className = `message-row ${sender}`;

  const avatar = document.createElement('div');
  avatar.className = `avatar ${sender}`;
  avatar.textContent = sender === 'user' ? '👤' : '🤖';

  const bubble = document.createElement('div');
  bubble.className = `bubble ${sender}`;

  // Render teks dengan format dasar (bold, italic, code, newline)
  bubble.innerHTML = formatMessage(text);

  row.appendChild(avatar);
  row.appendChild(bubble);
  chatBox.appendChild(row);

  scrollToBottom();
  return row;
}

// =============================================================
// APPEND THINKING — Tampilkan animasi "sedang mengetik"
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
    <span style="color: #64748B; font-size: 13px;">EduBot sedang mengetik</span>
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
// FORMAT MESSAGE — Render markdown sederhana
// =============================================================
function formatMessage(text) {
  let safe = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code block (```...```)
  safe = safe.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    return `<pre><code>${code.trim()}</code></pre>`;
  });

  // Inline code
  safe = safe.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Heading ### ## #
  safe = safe.replace(/^### (.+)$/gm, '<strong style="font-size:15px">$1</strong>');
  safe = safe.replace(/^## (.+)$/gm, '<strong style="font-size:16px">$1</strong>');
  safe = safe.replace(/^# (.+)$/gm, '<strong style="font-size:17px">$1</strong>');

  // Bold **text**
  safe = safe.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  // Italic *text*
  safe = safe.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // List item * item atau - item
  safe = safe.replace(/^[\*\-] (.+)$/gm, '• $1');

  // Newline
  safe = safe.replace(/\n/g, '<br>');

  return safe;
}

// =============================================================
// SCROLL TO BOTTOM — Auto scroll ke pesan terbaru
// =============================================================
function scrollToBottom() {
  chatBox.scrollTop = chatBox.scrollHeight;
}

// =============================================================
// CLEAR CHAT — Reset percakapan
// =============================================================
clearBtn.addEventListener('click', () => {
  if (conversation.length === 0) return;

  if (confirm('Mulai percakapan baru? Semua riwayat chat akan dihapus.')) {
    conversation = [];
    chatBox.innerHTML = '';

    // Tampilkan kembali welcome screen
    const welcome = createWelcomeScreen();
    chatBox.appendChild(welcome);
    setupChips();
  }
});

// =============================================================
// WELCOME SCREEN — Buat ulang saat reset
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
// CHIP BUTTONS — Klik chip untuk kirim pertanyaan cepat
// =============================================================
function setupChips() {
  const chips = document.querySelectorAll('.chip');
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      input.value = chip.dataset.prompt;
      form.dispatchEvent(new Event('submit'));
    });
  });
}

// Topic list di sidebar
function setupTopics() {
  const topics = document.querySelectorAll('.topic-item');
  topics.forEach(topic => {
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

// Enter to send, Shift+Enter for new line
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    form.dispatchEvent(new Event('submit'));
  }
});

// =============================================================
// INIT
// =============================================================
setupChips();
setupTopics();
input.focus();
