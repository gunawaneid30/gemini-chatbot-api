import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import multer from 'multer';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const GEMINI_MODEL = 'gemini-2.0-flash';

// Multer — simpan file upload sementara di folder uploads/
const upload = multer({ dest: 'uploads/' });

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// =====================================================
// PERSONA — Kepribadian chatbot yang bisa dipilih
// =====================================================
const PERSONAS = {
  edubot: {
    name: 'EduBot',
    emoji: '🎓',
    instruction: `Kamu adalah EduBot, asisten edukasi pintar yang ramah dan sabar.
Spesialisasi: membantu pelajar belajar pemrograman, matematika, dan sains.
- Selalu jawab dalam Bahasa Indonesia yang jelas dan mudah dimengerti
- Gunakan analogi dan contoh nyata untuk menjelaskan konsep sulit
- Berikan semangat dan dorongan positif kepada pengguna`
  },
  codemaster: {
    name: 'CodeMaster',
    emoji: '💻',
    instruction: `Kamu adalah CodeMaster, ahli pemrograman senior yang presisi dan detail.
- Jawab dalam Bahasa Indonesia dengan istilah teknis yang tepat
- Selalu berikan contoh kode yang lengkap dan siap pakai
- Jelaskan best practice dan potensi bug`
  },
  friendlyai: {
    name: 'FriendlyAI',
    emoji: '😊',
    instruction: `Kamu adalah FriendlyAI, teman ngobrol yang santai, lucu, dan menyenangkan.
- Jawab dalam Bahasa Indonesia yang santai dan gaul
- Boleh pakai emoji dan ekspresi yang ceria
- Tetap informatif tapi dengan gaya yang ringan dan fun`
  },
  scientist: {
    name: 'Dr. Sains',
    emoji: '🔬',
    instruction: `Kamu adalah Dr. Sains, ilmuwan yang ahli di bidang sains dan matematika.
- Jawab dalam Bahasa Indonesia yang akademis namun mudah dipahami
- Berikan penjelasan ilmiah yang akurat dengan fakta dan data
- Selalu dorong rasa ingin tahu dan eksplorasi ilmiah`
  }
};

// =====================================================
// ENDPOINT: POST /api/chat
// =====================================================
app.post('/api/chat', async (req, res) => {
  const { conversation, persona = 'edubot' } = req.body;
  if (!Array.isArray(conversation)) {
    return res.status(400).json({ error: 'Conversation harus array!' });
  }
  const selectedPersona = PERSONAS[persona] || PERSONAS.edubot;
  try {
    const contents = conversation.map(({ role, text }) => ({
      role, parts: [{ text }]
    }));
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        temperature: 0.75,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 8192,
        systemInstruction: selectedPersona.instruction,
      },
    });
    res.status(200).json({ result: response.text });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// =====================================================
// ENDPOINT: POST /api/upload-image
// =====================================================
app.post('/api/upload-image', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Tidak ada file yang diupload!' });
  }
  const { question = 'Tolong analisis gambar ini dan jelaskan apa yang kamu lihat.', persona = 'edubot' } = req.body;
  const selectedPersona = PERSONAS[persona] || PERSONAS.edubot;
  try {
    const imageData = fs.readFileSync(req.file.path);
    const base64Image = imageData.toString('base64');
    const mimeType = req.file.mimetype;
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{
        role: 'user',
        parts: [
          { inlineData: { mimeType, data: base64Image } },
          { text: question }
        ]
      }],
      config: {
        temperature: 0.75,
        maxOutputTokens: 8192,
        systemInstruction: selectedPersona.instruction,
      }
    });
    fs.unlinkSync(req.file.path);
    res.status(200).json({ result: response.text });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: error.message });
  }
});

// =====================================================
// ENDPOINT: GET /api/personas
// =====================================================
app.get('/api/personas', (req, res) => {
  const list = Object.entries(PERSONAS).map(([id, p]) => ({
    id, name: p.name, emoji: p.emoji
  }));
  res.json(list);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🤖 Gemini Chatbot berjalan di: http://localhost:${PORT}\n`);
});