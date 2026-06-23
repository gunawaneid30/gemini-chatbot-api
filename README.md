# 🤖 EduBot — AI Education Chatbot

Chatbot berbasis **Google Gemini 2.5 Flash** yang dirancang sebagai asisten belajar cerdas untuk membantu pelajar memahami konsep pemrograman, matematika, dan sains.

> Final Project — **AI Productivity and AI API Integration for Developers**  
> Organized by **Hacktiv8** | AI Opportunity Fund: Asia Pacific

---

## ✨ Fitur Utama

- 💬 **Multi-turn conversation** — Chatbot mengingat konteks percakapan sebelumnya
- 🎯 **System Instruction kustom** — Persona "EduBot" yang ramah dan sabar
- 🌡️ **Parameter yang dikonfigurasi** — temperature, topK, topP disesuaikan untuk edukasi
- ⚡ **Real-time response** — Jawaban langsung dari Gemini 2.5 Flash
- 📱 **Responsive UI** — Tampil sempurna di desktop maupun mobile
- 🧠 **Starter chips & topic sidebar** — Navigasi topik belajar yang mudah
- ✍️ **Format markdown dasar** — Bold, italic, code block otomatis dirender

---

## 🛠️ Tech Stack

| Layer    | Teknologi                          |
|----------|------------------------------------|
| Frontend | Vanilla JavaScript, HTML5, CSS3    |
| Backend  | Node.js + Express.js               |
| AI Model | Google Gemini 2.5 Flash            |
| Library  | `@google/genai`, `dotenv`, `cors`  |

---

## 📁 Struktur Project

```
gemini-chatbot-api/
├── public/              # Frontend (statis)
│   ├── index.html       # Halaman utama chatbot
│   ├── style.css        # Stylesheet UI
│   └── script.js        # Logika frontend & API call
├── .env                 # API key (JANGAN di-commit!)
├── .env.example         # Template konfigurasi
├── .gitignore           # node_modules, .env dikecualikan
├── index.js             # Backend Express + Gemini API
├── package.json         # Dependencies project
└── README.md            # Dokumentasi ini
```

---

## 🚀 Cara Menjalankan

### 1. Clone / Download Project

```bash
git clone https://github.com/USERNAME/gemini-chatbot-api.git
cd gemini-chatbot-api
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Konfigurasi API Key

Salin file template dan isi API key:

```bash
cp .env.example .env
```

Edit file `.env`:

```
GEMINI_API_KEY=your_gemini_api_key_here
PORT=3000
```

> 💡 Dapatkan API key gratis di: https://aistudio.google.com/app/apikey

### 4. Jalankan Server

```bash
node index.js
```

### 5. Buka di Browser

```
http://localhost:3000
```

---

## ⚙️ Konfigurasi Gemini API

Parameter AI dapat dikustomisasi di `index.js`:

```js
config: {
  temperature: 0.75,    // 0.0 = presisi/faktual | 2.0 = sangat kreatif
  topK: 40,             // Batasi jumlah token kandidat (1-40)
  topP: 0.95,           // Nucleus sampling (0.0-1.0)
  maxOutputTokens: 1024,
  systemInstruction: SYSTEM_INSTRUCTION,
}
```

### Mengubah Persona Chatbot

Edit variabel `SYSTEM_INSTRUCTION` di `index.js` untuk mengubah kepribadian, gaya bahasa, atau domain chatbot:

```js
const SYSTEM_INSTRUCTION = `
Kamu adalah [nama bot], [deskripsi singkat].
- [Aturan 1]
- [Aturan 2]
`;
```

---

## 🎨 Kustomisasi Use Case

Project ini mudah dimodifikasi untuk use case lain:

| Use Case            | Ubah SYSTEM_INSTRUCTION menjadi...                   |
|---------------------|------------------------------------------------------|
| Customer Service    | Asisten layanan pelanggan untuk produk X             |
| Travel Assistant    | Pemandu wisata yang merekomendasikan destinasi       |
| Health Info Bot     | Informasi kesehatan umum (bukan nasihat medis)       |
| Cooking Assistant   | Chef AI yang berbagi resep dan tips memasak          |

---

## 📡 API Endpoint

### `POST /api/chat`

Mengirim percakapan ke Gemini dan mendapatkan respons AI.

**Request Body:**
```json
{
  "conversation": [
    { "role": "user", "text": "Apa itu variabel?" },
    { "role": "model", "text": "Variabel adalah..." },
    { "role": "user", "text": "Berikan contohnya!" }
  ]
}
```

**Response Success (200):**
```json
{
  "result": "Tentu! Contoh variabel dalam JavaScript..."
}
```

**Response Error (500):**
```json
{
  "error": "Pesan error dari server"
}
```

---

## 🔒 Keamanan

- File `.env` **tidak di-commit** ke GitHub (tercantum di `.gitignore`)
- API key disimpan di environment variable, bukan hardcode di kode
- Gemini AI logic berjalan di **backend**, bukan di browser

---

## 📸 Screenshots

> *(Tambahkan screenshot UI di sini setelah menjalankan project)*

---

## 👨‍💻 Author

Dibuat sebagai **Final Project** program pelatihan:  
**AI Productivity and AI API Integration for Developers**  
by Hacktiv8 — AI Opportunity Fund: Asia Pacific

---

## 📄 License

MIT License
