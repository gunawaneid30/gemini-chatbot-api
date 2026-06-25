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
const GEMINI_MODEL = 'gemini-2.5-flash';

const upload = multer({ dest: 'uploads/' });
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const PERSONAS = {
  edubot: {
    name: 'EduBot', emoji: '🎓',
    instruction: `Kamu adalah EduBot, asisten edukasi pintar yang ramah dan sabar.
Spesialisasi: membantu pelajar belajar pemrograman, matematika, dan sains.
- Selalu jawab dalam Bahasa Indonesia yang jelas dan mudah dimengerti
- Gunakan analogi dan contoh nyata untuk menjelaskan konsep sulit
- Berikan semangat dan dorongan positif kepada pengguna`
  },
  codemaster: {
    name: 'CodeMaster', emoji: '💻',
    instruction: `Kamu adalah CodeMaster, ahli pemrograman senior yang presisi dan detail.
- Jawab dalam Bahasa Indonesia dengan istilah teknis yang tepat
- Selalu berikan contoh kode yang lengkap dan siap pakai
- Jelaskan best practice dan potensi bug`
  },
  friendlyai: {
    name: 'FriendlyAI', emoji: '😊',
    instruction: `Kamu adalah FriendlyAI, teman ngobrol yang santai, lucu, dan menyenangkan.
- Jawab dalam Bahasa Indonesia yang santai dan gaul
- Boleh pakai emoji dan ekspresi yang ceria
- Tetap informatif tapi dengan gaya yang ringan dan fun`
  },
  scientist: {
    name: 'Dr. Sains', emoji: '🔬',
    instruction: `Kamu adalah Dr. Sains, ilmuwan yang ahli di bidang sains dan matematika.
- Jawab dalam Bahasa Indonesia yang akademis namun mudah dipahami
- Berikan penjelasan ilmiah yang akurat dengan fakta dan data
- Selalu dorong rasa ingin tahu dan eksplorasi ilmiah`
  }
};

app.post('/api/chat', async (req, res) => {
  const { conversation, persona = 'edubot' } = req.body;
  if (!Array.isArray(conversation)) return res.status(400).json({ error: 'Conversation harus array!' });
  const selectedPersona = PERSONAS[persona] || PERSONAS.edubot;
  try {
    const contents = conversation.map(({ role, text }) => ({ role, parts: [{ text }] }));
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL, contents,
      config: { temperature: 0.75, topK: 40, topP: 0.95, maxOutputTokens: 8192, systemInstruction: selectedPersona.instruction }
    });
    res.status(200).json({ result: response.text });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/upload-image', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Tidak ada file gambar!' });
  const { question = 'Tolong analisis gambar ini.', persona = 'edubot' } = req.body;
  const selectedPersona = PERSONAS[persona] || PERSONAS.edubot;
  try {
    const base64Image = fs.readFileSync(req.file.path).toString('base64');
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: 'user', parts: [{ inlineData: { mimeType: req.file.mimetype, data: base64Image } }, { text: question }] }],
      config: { temperature: 0.75, maxOutputTokens: 8192, systemInstruction: selectedPersona.instruction }
    });
    fs.unlinkSync(req.file.path);
    res.status(200).json({ result: response.text });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/upload-document', upload.single('document'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Tidak ada file dokumen!' });
  const { question = 'Tolong baca dan rangkum isi dokumen ini.', persona = 'edubot' } = req.body;
  const selectedPersona = PERSONAS[persona] || PERSONAS.edubot;
  try {
    const fileContent = fs.readFileSync(req.file.path);
    let response;
    if (req.file.mimetype === 'text/plain' || req.file.originalname.match(/\.(txt|md)$/i)) {
      const text = fileContent.toString('utf-8');
      response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [{ role: 'user', parts: [{ text: `Isi dokumen:\n\n${text}\n\n${question}` }] }],
        config: { temperature: 0.75, maxOutputTokens: 8192, systemInstruction: selectedPersona.instruction }
      });
    } else {
      const base64Doc = fileContent.toString('base64');
      response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'application/pdf', data: base64Doc } }, { text: question }] }],
        config: { temperature: 0.75, maxOutputTokens: 8192, systemInstruction: selectedPersona.instruction }
      });
    }
    fs.unlinkSync(req.file.path);
    res.status(200).json({ result: response.text });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/personas', (req, res) => {
  res.json(Object.entries(PERSONAS).map(([id, p]) => ({ id, name: p.name, emoji: p.emoji })));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🤖 Gemini Chatbot berjalan di: http://localhost:${PORT}`);
  console.log(`🔑 API Key: ${process.env.GEMINI_API_KEY ? '✅ Terkonfigurasi' : '❌ BELUM DISET'}\n`);
});
