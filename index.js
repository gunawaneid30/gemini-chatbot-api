import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

// ==== Setup __dirname untuk ESM (import style) ====
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Inisialisasi Gemini AI client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Model Gemini yang digunakan
const GEMINI_MODEL = 'gemini-2.5-flash';

// ==== Middleware ====
app.use(cors());
app.use(express.json());

// ==== Serve file statis frontend (HTML, JS, CSS) ====
app.use(express.static(path.join(__dirname, 'public')));

// ============================================================
// SYSTEM INSTRUCTION — "Kepribadian" chatbot kamu
// Kustomisasi bagian ini sesuai use case yang kamu inginkan!
// ============================================================
const SYSTEM_INSTRUCTION = `
Kamu adalah EduBot, asisten edukasi pintar yang ramah dan sabar.
Spesialisasi kamu: membantu pelajar dan mahasiswa belajar konsep-konsep
pemrograman, matematika, dan sains dengan cara yang mudah dipahami.

Panduan perilaku:
- Selalu jawab dalam Bahasa Indonesia yang jelas dan mudah dimengerti
- Gunakan analogi dan contoh nyata untuk menjelaskan konsep sulit
- Jika ada kode, tampilkan dengan format yang rapi
- Berikan semangat dan dorongan positif kepada pengguna
- Jika pertanyaan di luar topik edukasi, tetap jawab dengan sopan namun arahkan kembali ke topik belajar
- Maksimal panjang jawaban: 300 kata, kecuali perlu penjelasan lebih panjang
`;

// ============================================================
// ENDPOINT POST /api/chat — Terima percakapan & kirim ke Gemini
// ============================================================
app.post('/api/chat', async (req, res) => {
  const { conversation } = req.body;

  // Validasi input
  if (!Array.isArray(conversation)) {
    return res.status(400).json({ error: 'Field "conversation" harus berupa array!' });
  }

  try {
    // Format percakapan ke format yang kompatibel dengan Gemini
    const contents = conversation.map(({ role, text }) => ({
      role,
      parts: [{ text }]
    }));

    // Kirim ke Gemini dengan konfigurasi parameter
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        // Parameter kreatif — sesuaikan sesuai kebutuhan
        temperature: 0.75,   // 0.0 = faktual/presisi, 2.0 = sangat kreatif
        topK: 40,            // Membatasi token kandidat teratas
        topP: 0.95,          // Nucleus sampling
        maxOutputTokens: 1024,
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });

    // Kembalikan respons AI ke frontend
    res.status(200).json({ result: response.text });

  } catch (error) {
    console.error('Error memanggil Gemini API:', error);
    res.status(500).json({ error: error.message || 'Terjadi kesalahan pada server.' });
  }
});

// ============================================================
// Jalankan server
// ============================================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🤖 Gemini Chatbot berjalan di: http://localhost:${PORT}`);
  console.log(`📚 Model: ${GEMINI_MODEL}`);
  console.log(`🔑 API Key: ${process.env.GEMINI_API_KEY ? '✅ Terkonfigurasi' : '❌ BELUM DISET (tambahkan di file .env)'}\n`);
});
