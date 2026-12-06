require('dotenv').config();
const express = require('express');
const { PollyClient, SynthesizeSpeechCommand } = require('@aws-sdk/client-polly');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(express.static('public'));

const polly = new PollyClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

app.post('/generate', async (req, res) => {
  try {
    const { text, languageCode, voiceId } = req.body;
    if (!text) return res.status(400).json({ error: 'Please enter some text' });

    const command = new SynthesizeSpeechCommand({
      Text: text,
      OutputFormat: 'mp3',
      LanguageCode: languageCode || 'en-US',
      VoiceId: voiceId || 'Joanna',
      Engine: 'neural'
    });

    const response = await polly.send(command);
    const fileName = `speech-${Date.now()}.mp3`;
    const publicDir = path.join(__dirname, 'public');
    
    if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir);
    
    const chunks = [];
    for await (const chunk of response.AudioStream) {
      chunks.push(chunk);
    }
    fs.writeFileSync(path.join(publicDir, fileName), Buffer.concat(chunks));
    
    res.json({ audioUrl: `/${fileName}` });
  } catch (err) {
    console.error('❌ Error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate speech' });
  }
});

app.listen(PORT, () => console.log(`✅ Server: http://localhost:${PORT}`));
