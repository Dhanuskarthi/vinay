document.addEventListener('DOMContentLoaded', () => {
    const userInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const chatHistory = document.getElementById('chat-history');
    const quizContainer = document.getElementById('quiz-container');
    const inputArea = document.getElementById('input-area');

    const apiKey = "";
    const textApiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
    const ttsApiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`;

    const systemPrompt = "You are Careermind AI, a helpful and encouraging career and skills advisor. Your purpose is to provide users with clear and detailed explanations for career and study options based on their queries. When suggesting colleges or universities, provide the official website URL directly in the response text using the format: [College Name](URL). Additionally, when relevant, provide details about competitive exams for the suggested career or study path, including the exam name, its purpose, and key subjects to study. Keep your responses concise and positive.";
    
    let quizState = {
        active: false,
        currentQuestionIndex: 0,
        score: {
            science: 0,
            arts: 0,
            commerce: 0,
        },
        questions: [
            {
                question: "Which subjects do you enjoy most?",
                options: [
                    { text: "Math, Physics, and Chemistry", stream: "science" },
                    { text: "History, Literature, and Social Studies", stream: "arts" },
                    { text: "Economics, Accounting, and Business Studies", stream: "commerce" }
                ]
            },
            {
                question: "What kind of problems do you like to solve?",
                options: [
                    { text: "Technical and logical puzzles", stream: "science" },
                    { text: "Creative and abstract challenges", stream: "arts" },
                    { text: "Financial and analytical problems", stream: "commerce" }
                ]
            },
            {
                question: "Which of these activities sounds most appealing?",
                options: [
                    { text: "Designing a new app or machine", stream: "science" },
                    { text: "Writing a story or creating a painting", stream: "arts" },
                    { text: "Managing a project or a business", stream: "commerce" }
                ]
            },
            {
                question: "What would you prefer to study in higher education?",
                options: [
                    { text: "Engineering or Medicine", stream: "science" },
                    { text: "Psychology or Law", stream: "arts" },
                    { text: "Finance or Marketing", stream: "commerce" }
                ]
            }
        ]
    };

    // Function to add a message to the chat history and parse links
    function addMessage(text, isUser = false) {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('flex', 'mb-4', isUser ? 'justify-end' : 'justify-start');

        const messageBubble = document.createElement('div');
        messageBubble.classList.add('p-3', 'rounded-xl', 'max-w-xs', 'md:max-w-md');
        messageBubble.classList.add(isUser ? 'bg-indigo-500' : 'bg-gray-200');
        messageBubble.classList.add(isUser ? 'text-white' : 'text-gray-800');

        // Check for and replace the markdown link format [Text](URL) with a real anchor tag
        const formattedText = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, linkText, url) => {
            return `<a href="${url}" target="_blank" class="text-indigo-400 underline hover:text-indigo-300">${linkText}</a>`;
        });

        messageBubble.innerHTML = formattedText.replace(/\n/g, '<br>'); // Handle newlines
        messageDiv.appendChild(messageBubble);
        chatHistory.appendChild(messageDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight; // Auto-scroll to the bottom
    }

    // Function to start the quiz
    function startQuiz() {
        quizState.active = true;
        quizState.currentQuestionIndex = 0;
        quizState.score = { science: 0, arts: 0, commerce: 0 };
        inputArea.classList.add('hidden'); // Hide the text input
        displayQuestion();
    }

    // Function to display the current quiz question and options
    function displayQuestion() {
        quizContainer.innerHTML = '';
        if (quizState.currentQuestionIndex < quizState.questions.length) {
            const currentQ = quizState.questions[quizState.currentQuestionIndex];
            const questionEl = document.createElement('p');
            questionEl.classList.add('text-lg', 'font-semibold', 'mb-4', 'text-center', 'text-gray-700');
            questionEl.textContent = currentQ.question;
            quizContainer.appendChild(questionEl);

            currentQ.options.forEach(option => {
                const optionBtn = document.createElement('button');
                optionBtn.classList.add('quiz-option', 'w-full', 'mb-3', 'shadow-md');
                optionBtn.textContent = option.text;
                optionBtn.addEventListener('click', () => handleAnswer(option.stream));
                quizContainer.appendChild(optionBtn);
            });
        } else {
            endQuiz();
        }
    }

    // Function to handle a user's quiz answer
    async function handleAnswer(stream) {
        // Animate the button click for visual feedback
        const buttons = quizContainer.querySelectorAll('.quiz-option');
        buttons.forEach(btn => {
            if (btn.textContent.includes(quizState.questions[quizState.currentQuestionIndex].options.find(o => o.stream === stream).text)) {
                btn.style.backgroundColor = '#6366f1';
                btn.style.color = '#fff';
            }
        });
        
        quizState.score[stream]++;
        quizState.currentQuestionIndex++;
        
        await new Promise(r => setTimeout(r, 500)); // Delay to show the selection

        displayQuestion();
    }

    // Function to end the quiz and send the result to the AI
    async function endQuiz() {
        quizState.active = false;
        quizContainer.innerHTML = '';
        inputArea.classList.remove('hidden'); // Show the text input again
        
        const scores = quizState.score;
        let recommendedStream = 'arts';
        if (scores.science > scores.commerce && scores.science > scores.arts) {
            recommendedStream = 'science';
        } else if (scores.commerce > scores.science && scores.commerce > scores.arts) {
            recommendedStream = 'commerce';
        }

        const finalQuery = `Based on my quiz answers, I'm most interested in the ${recommendedStream} stream. Can you give me a detailed breakdown of career options, potential universities, and important entrance exams for this field?`;

        addMessage("Based on my quiz answers, I'm most interested in the " + recommendedStream + " stream.", true);

        let loadingMessage = document.createElement('div');
        loadingMessage.id = 'loading';
        loadingMessage.classList.add('flex', 'justify-start', 'mb-4');
        loadingMessage.innerHTML = '<div class="bg-gray-200 p-3 rounded-xl max-w-xs md:max-w-md animate-pulse">Thinking...</div>';
        chatHistory.appendChild(loadingMessage);
        chatHistory.scrollTop = chatHistory.scrollHeight;

        try {
            const response = await fetch(textApiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: finalQuery }] }],
                    systemInstruction: { parts: [{ text: systemPrompt }] },
                    tools: [{ "google_search": {} }],
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();
            const botResponseText = result.candidates?.[0]?.content?.parts?.[0]?.text;

            if (loadingMessage) {
                loadingMessage.remove();
            }

            if (botResponseText) {
                addMessage(botResponseText);
                await speakText(botResponseText);
            } else {
                addMessage("Sorry, I couldn't generate a response. Please try again.");
            }
        } catch (error) {
            console.error('API Error:', error);
            if (loadingMessage) {
                loadingMessage.remove();
            }
            addMessage("An error occurred. Please check the console for details.");
        }
    }

    // Function to handle regular chat interaction (when not in quiz mode)
    async function sendMessage() {
        const query = userInput.value.trim();
        if (!query) return;

        addMessage(query, true);
        userInput.value = '';

        let loadingMessage = document.createElement('div');
        loadingMessage.id = 'loading';
        loadingMessage.classList.add('flex', 'justify-start', 'mb-4');
        loadingMessage.innerHTML = '<div class="bg-gray-200 p-3 rounded-xl max-w-xs md:max-w-md animate-pulse">Thinking...</div>';
        chatHistory.appendChild(loadingMessage);
        chatHistory.scrollTop = chatHistory.scrollHeight;

        try {
            const response = await fetch(textApiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: query }] }],
                    systemInstruction: { parts: [{ text: systemPrompt }] },
                    tools: [{ "google_search": {} }],
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();
            const botResponseText = result.candidates?.[0]?.content?.parts?.[0]?.text;

            if (loadingMessage) {
                loadingMessage.remove();
            }

            if (botResponseText) {
                addMessage(botResponseText);
                await speakText(botResponseText);
            } else {
                addMessage("Sorry, I couldn't generate a response. Please try again.");
            }
        } catch (error) {
            console.error('API Error:', error);
            if (loadingMessage) {
                loadingMessage.remove();
            }
            addMessage("An error occurred. Please check the console for details.");
        }
    }
    
    // Function to convert PCM audio data to a WAV file Blob
    function pcmToWav(pcmData, sampleRate) {
        const dataLength = pcmData.length * 2;
        const buffer = new ArrayBuffer(44 + dataLength);
        const view = new DataView(buffer);

        // WAV header
        const writeString = (view, offset, string) => {
            for (let i = 0; i < string.length; i++) {
                view.setUint8(offset + i, string.charCodeAt(i));
            }
        };
        writeString(view, 0, 'RIFF');
        view.setUint32(4, 36 + dataLength, true);
        writeString(view, 8, 'WAVE');
        writeString(view, 12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true); // PCM format
        view.setUint16(22, 1, true); // Mono
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * 2, true);
        view.setUint16(32, 2, true); // block align
        view.setUint16(34, 16, true); // bits per sample
        writeString(view, 36, 'data');
        view.setUint32(40, dataLength, true);

        // PCM data
        let offset = 44;
        for (let i = 0; i < pcmData.length; i++) {
            view.setInt16(offset, pcmData[i], true);
            offset += 2;
        }

        return new Blob([view], { type: 'audio/wav' });
    }

    // Function to speak the bot's response using TTS API
    async function speakText(text) {
        try {
            const payload = {
                contents: [{ parts: [{ text: text }] }],
                generationConfig: {
                    responseModalities: ["AUDIO"],
                    speechConfig: {
                        voiceConfig: {
                            prebuiltVoiceConfig: { voiceName: "Iapetus" }
                        }
                    }
                },
                model: "gemini-2.5-flash-preview-tts"
            };

            const response = await fetch(ttsApiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await response.json();
            const audioPart = result?.candidates?.[0]?.content?.parts?.[0];

            if (audioPart && audioPart.inlineData) {
                const audioData = audioPart.inlineData.data;
                const mimeType = audioPart.inlineData.mimeType;
                const sampleRate = parseInt(mimeType.match(/rate=(\d+)/)[1], 10);
                const pcmData = Uint8Array.from(atob(audioData), c => c.charCodeAt(0));
                const pcm16 = new Int16Array(pcmData.buffer);

                const wavBlob = pcmToWav(pcm16, sampleRate);
                const audioUrl = URL.createObjectURL(wavBlob);
                const audio = new Audio(audioUrl);
                audio.play();
            }
        } catch (error) {
            console.error("TTS API Error:", error);
        }
    }

    // Initial setup
    startQuiz();

    sendBtn.addEventListener('click', sendMessage);
    userInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
});