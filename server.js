
require('dotenv').config();

const express = require('express');
const {
  PollyClient,
  SynthesizeSpeechCommand
} = require('@aws-sdk/client-polly');

const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// AWS Polly client
// Local development: credentials are read from .env
// AWS deployment: credentials can come from an IAM role
const polly = new PollyClient({
  region: process.env.AWS_REGION || 'eu-north-1'
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Tanseer Speech Studio is running'
  });
});

// Generate speech
app.post('/generate', async (req, res) => {
  try {
    const { text, languageCode, voiceId } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({
        error: 'Please enter some text'
      });
    }

    if (text.length > 3000) {
      return res.status(400).json({
        error: 'Text must not exceed 3000 characters'
      });
    }

    const command = new SynthesizeSpeechCommand({
      Text: text,
      OutputFormat: 'mp3',
      LanguageCode: languageCode || 'en-US',
      VoiceId: voiceId || 'Joanna',
      Engine: 'neural'
    });

    const response = await polly.send(command);

    const chunks = [];

    for await (const chunk of response.AudioStream) {
      chunks.push(chunk);
    }

    const fileName = `speech-${Date.now()}.mp3`;
    const publicDir = path.join(__dirname, 'public');

    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }

    fs.writeFileSync(
      path.join(publicDir, fileName),
      Buffer.concat(chunks)
    );

    res.json({
      success: true,
      audioUrl: `/${fileName}`
    });

  } catch (err) {
    console.error('Amazon Polly Error:', err);

    res.status(500).json({
      error: 'Speech generation failed. Check AWS Polly permissions and configuration.'
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Tanseer Speech Studio running at http://localhost:${PORT}`);
});
