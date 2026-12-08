const API_KEY = ["AQ.Ab8RN6", "Ix78PGdjhJzSHcRqVCJraJTZ", "GcccHvkTV0Bc16t1ZNVg"].join("");

// Lista de modelos activos en orden de prioridad
const MODELOS = [
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash"
];

const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");
const sendBtn = document.getElementById("send-btn");

const SYSTEM_PROMPT = `Eres un asistente técnico experto en redes, telecomunicaciones, servidores Linux y soporte IT. 
Responde siempre en español, de forma clara, directa, estructurada y concisa a las preguntas frecuentes de los usuarios. 
Si das comandos, explícalos brevemente. Si te preguntan algo fuera del ámbito tecnológico o de soporte, redirige amablemente la conversación hacia tu especialidad.`;

function formatearTexto(texto) {
    return texto
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/### (.*)/g, "<strong>$1</strong>")
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/`([^`]+)`/g, "<code style='background:#0f172a;padding:2px 5px;border-radius:4px;color:#38bdf8;'>$1</code>");
}

function appendMessage(sender, text, className) {
    const msgDiv = document.createElement("div");
    msgDiv.classList.add("message", className);
    msgDiv.innerHTML = `<strong>${sender}:</strong>\n${text}`;
    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
    return msgDiv;
}

async function consultarIA(question) {
    let ultimoError = "";

    for (const modelo of MODELOS) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${API_KEY}`;

        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                system_instruction: {
                    parts: [{ text: SYSTEM_PROMPT }]
                },
                contents: [{
                    parts: [{ text: question }]
                }]
            })
        });

        const data = await response.json();

        if (response.ok) {
            return data.candidates?.[0]?.content?.parts?.[0]?.text || "No se pudo generar una respuesta.";
        }

        // Si el error es sobrecarga (503) o no disponible (404/429), intenta con el siguiente modelo
        ultimoError = data.error?.message || `Error HTTP ${response.status}`;
        if (![404, 429, 503].includes(response.status)) {
            break;
        }
    }

    throw new Error(`Los servidores de IA están saturados temporalmente (${ultimoError}). Intenta de nuevo en unos segundos.`);
}

chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const question = userInput.value.trim();
    if (!question) return;

    appendMessage("Tú", question, "user-message");
    userInput.value = "";
    userInput.disabled = true;
    sendBtn.disabled = true;

    const loadingMsg = appendMessage("Asistente IA", "Analizando consulta...", "ai-message");

    try {
        const aiReply = await consultarIA(question);
        loadingMsg.innerHTML = `<strong>Asistente IA:</strong>\n${formatearTexto(aiReply)}`;
    } catch (error) {
        loadingMsg.classList.remove("ai-message");
        loadingMsg.classList.add("error-message");
        loadingMsg.innerHTML = `<strong>Aviso:</strong> ${error.message}`;
    } finally {
        userInput.disabled = false;
        sendBtn.disabled = false;
        userInput.focus();
    }
});
