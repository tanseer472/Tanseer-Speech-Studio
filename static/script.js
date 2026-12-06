async function generateSpeech() {
    const text = document.getElementById('textInput').value;
    const audioPlayer = document.getElementById('audioPlayer');
    const messageDiv = document.getElementById('message');

    if (!text.trim()) {
        messageDiv.innerHTML = '<p style="color:red">⚠️ Pehle kuch text likhein!</p>';
        return;
    }

    messageDiv.innerHTML = '<p style="color:blue">⏳ Voice generate ho rahi hai...</p>';

    try {
        const response = await fetch('/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text })
        });

        const result = await response.json();

        if (result.success) {
            messageDiv.innerHTML = '<p style="color:green">✅ Voice tayyar ho gayi!</p>';
            audioPlayer.src = result.audio_url;
            audioPlayer.style.display = 'block';
        } else {
            messageDiv.innerHTML = `<p style="color:red">❌ Error: ${result.error}</p>`;
        }
    } catch (error) {
        messageDiv.innerHTML = `<p style="color:red">❌ Error: ${error.message}</p>`;
    }
}
