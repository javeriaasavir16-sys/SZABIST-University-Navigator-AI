const API_URL = "https://szabist-university-navigator-ai-mfc.vercel.app/chat";

// ==========================================
// PAGE NAVIGATION
// ==========================================
const pages = document.querySelectorAll(".page");
const navLinks = document.querySelectorAll(".nav-link");
const pageTitle = document.getElementById("pageTitle");

function openPage(pageId) {
    const target = document.getElementById(pageId);
    if (!target) return;

    pages.forEach(page => page.classList.remove("active"));
    target.classList.add("active");

    navLinks.forEach(link => {
        link.classList.toggle("active", link.dataset.page === pageId);
    });

    const activeLink = document.querySelector(
        `.nav-link[data-page="${pageId}"]`
    );

    if (pageTitle) {
        pageTitle.textContent = activeLink
            ? activeLink.textContent.trim()
            : target.querySelector("h2")?.textContent.trim() || "Dashboard";
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}

window.showPage = openPage;

navLinks.forEach(link => {
    link.addEventListener("click", () => openPage(link.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => openPage(button.dataset.go));
});

// ==========================================
// MARKDOWN ANSWER FORMATTER
// ==========================================
function formatInline(text) {
    const fragment = document.createDocumentFragment();
    const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;

    text.split(pattern).forEach(part => {
        if (part.startsWith("**") && part.endsWith("**")) {
            const strong = document.createElement("strong");
            strong.textContent = part.slice(2, -2);
            fragment.appendChild(strong);

        } else if (part.startsWith("`") && part.endsWith("`")) {
            const code = document.createElement("code");
            code.textContent = part.slice(1, -1);
            fragment.appendChild(code);

        } else if (part.startsWith("*") && part.endsWith("*")) {
            const italic = document.createElement("em");
            italic.textContent = part.slice(1, -1);
            fragment.appendChild(italic);

        } else {
            fragment.appendChild(document.createTextNode(part));
        }
    });

    return fragment;
}

function renderAnswer(container, answer) {
    container.replaceChildren();

    const cleaned = String(answer || "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/p>\s*<p>/gi, "\n\n")
        .replace(/<\/div>\s*<div>/gi, "\n\n")
        .replace(/<[^>]*>/g, "")
        .trim();

    const lines = cleaned.split("\n");
    let list = null;
    let listType = null;

    function closeList() {
        if (list) {
            container.appendChild(list);
            list = null;
            listType = null;
        }
    }

    lines.forEach(line => {
        const trimmed = line.trim();

        if (!trimmed) {
            closeList();
            return;
        }

        const heading = trimmed.match(/^#{1,6}\s+(.+)$/);

        if (heading) {
            closeList();
            const h = document.createElement("h3");
            h.appendChild(formatInline(heading[1]));
            container.appendChild(h);
            return;
        }

        const bullet = trimmed.match(/^[-*•]\s+(.+)$/);
        const numbered = trimmed.match(/^\d+[.)]\s+(.+)$/);

        if (bullet || numbered) {
            const currentType = bullet ? "ul" : "ol";

            if (!list || listType !== currentType) {
                closeList();
                list = document.createElement(currentType);
                listType = currentType;
            }

            const item = document.createElement("li");

            item.appendChild(formatInline(
                bullet ? bullet[1] : numbered[1]
            ));

            list.appendChild(item);
            return;
        }

        closeList();

        const paragraph = document.createElement("p");
        paragraph.appendChild(formatInline(trimmed));
        container.appendChild(paragraph);
    });

    closeList();
}

// ==========================================
// CHATBOT
// ==========================================
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");
const sendBtn = document.getElementById("sendBtn");

let chatBusy = false;

function addMessage(text, sender) {
    const message = document.createElement("div");

    message.className = `message ${
        sender === "user" ? "user-message" : "bot-message"
    }`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = sender === "user" ? "S" : "✧";

    const content = document.createElement("div");
    content.className = "message-content";

    const name = document.createElement("strong");

    name.textContent = sender === "user"
        ? "You"
        : "SZABIST AI Assistant";

    const body = document.createElement("div");
    body.className = "answer-body";

    if (sender === "bot") {
        renderAnswer(body, text);
    } else {
        body.textContent = text;
    }

    content.append(name, body);
    message.append(avatar, content);

    chatMessages.appendChild(message);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return body;
}

// ==========================================
// QUERY HISTORY
// ==========================================
function saveQuery(question) {
    const history = JSON.parse(
        localStorage.getItem("szabistQueryHistory") || "[]"
    );

    history.unshift({
        question,
        date: new Date().toLocaleString()
    });

    localStorage.setItem(
        "szabistQueryHistory",
        JSON.stringify(history.slice(0, 50))
    );

    displayQueryHistory();
}

function displayQueryHistory() {
    const container =
        document.getElementById("historyList") ||
        document.getElementById("queryHistory");

    if (!container) return;

    const history = JSON.parse(
        localStorage.getItem("szabistQueryHistory") || "[]"
    );

    container.replaceChildren();

    if (history.length === 0) {
        const message = document.createElement("p");
        message.textContent = "Your recent questions will appear here.";
        container.appendChild(message);
        return;
    }

    history.forEach(item => {
        const card = document.createElement("div");

        card.style.padding = "13px";
        card.style.marginTop = "10px";
        card.style.border = "1px solid #e3eaf2";
        card.style.borderRadius = "8px";

        const question = document.createElement("strong");

        question.textContent = item.question;
        question.style.display = "block";
        question.style.color = "#174b87";
        question.style.fontSize = "12px";

        const date = document.createElement("small");

        date.textContent = item.date;
        date.style.display = "block";
        date.style.marginTop = "7px";
        date.style.color = "#718096";

        card.append(question, date);
        container.appendChild(card);
    });
}

// ==========================================
// ASK AI ASSISTANT
// ==========================================
async function askAssistant(question) {
    if (chatBusy || !question.trim()) return;
    if (!chatMessages || !sendBtn) return;

    chatBusy = true;

    addMessage(question, "user");
    saveQuery(question);

    const waitingMessage = addMessage(
        "Searching university information...",
        "bot"
    );

    sendBtn.disabled = true;
    sendBtn.textContent = "Wait...";

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                question: question
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));

            throw new Error(
                errorData.detail || `Server error: ${response.status}`
            );
        }

        const data = await response.json();

        const answer =
            data.answer ||
            data.response ||
            data.message;

        if (!answer) {
            throw new Error("Backend returned an empty answer.");
        }

        renderAnswer(waitingMessage, answer);

        if (Array.isArray(data.sources) && data.sources.length > 0) {
            const sourceHeading = document.createElement("strong");

            sourceHeading.className = "source-heading";
            sourceHeading.textContent = "Official Sources";

            waitingMessage.appendChild(sourceHeading);

            data.sources.forEach(url => {
                const link = document.createElement("a");

                link.href = url;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                link.textContent = url;
                link.style.display = "block";

                waitingMessage.appendChild(link);
            });
        }

    } catch (error) {
        console.error("Chatbot API Error:", error);

        waitingMessage.replaceChildren();

        const errorText = document.createElement("p");

        errorText.textContent =
            "Sorry, I could not get an answer. " + error.message;

        waitingMessage.appendChild(errorText);

    } finally {
        chatBusy = false;

        sendBtn.disabled = false;
        sendBtn.textContent = "Send";

        if (chatInput) chatInput.focus();

        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

if (chatForm) {
    chatForm.addEventListener("submit", event => {
        event.preventDefault();

        const question = chatInput.value.trim();

        if (!question || chatBusy) return;

        chatInput.value = "";
        askAssistant(question);
    });
}

// Suggested questions
document.querySelectorAll(".suggestion").forEach(button => {
    button.addEventListener("click", () => {
        openPage("chatbot");
        askAssistant(button.textContent.trim());
    });
});

// Clear chat
const clearChat = document.getElementById("clearChat");

if (clearChat) {
    clearChat.addEventListener("click", () => {
        if (chatBusy) return;

        chatMessages.replaceChildren();

        addMessage(
            "Assalam-o-Alaikum! Chat cleared. Ask me anything about SZABIST Islamabad.",
            "bot"
        );
    });
}

// ==========================================
// ATTENDANCE CALCULATOR
// ==========================================
const attendanceBtn = document.getElementById("attendanceBtn");

if (attendanceBtn) {
    attendanceBtn.addEventListener("click", () => {
        const total = Number(
            document.getElementById("totalClasses").value
        );

        const attended = Number(
            document.getElementById("attendedClasses").value
        );

        const result = document.getElementById("attendanceResult");

        if (
            !Number.isInteger(total) ||
            !Number.isInteger(attended) ||
            total < 1 ||
            attended < 0 ||
            attended > total
        ) {
            result.textContent = "Please enter valid class numbers.";
            return;
        }

        const percentage = (attended / total) * 100;

        result.textContent =
            `Your attendance is ${percentage.toFixed(2)}%.`;
    });
}

// ==========================================
// GPA CALCULATOR
// ==========================================
const gpaBtn = document.getElementById("gpaBtn");

if (gpaBtn) {
    gpaBtn.addEventListener("click", () => {
        const points = Number(
            document.getElementById("gradePoints").value
        );

        const credits = Number(
            document.getElementById("creditHours").value
        );

        const result = document.getElementById("gpaResult");

        if (
            !Number.isFinite(points) ||
            points < 0 ||
            points > 4 ||
            !Number.isInteger(credits) ||
            credits < 1
        ) {
            result.textContent =
                "Enter grade points from 0 to 4 and valid credit hours.";
            return;
        }

        result.textContent =
            `Course quality points: ${(points * credits).toFixed(2)}.`;
    });
}

// ==========================================
// APPLICATION GENERATOR
// ==========================================
const generateAppBtn = document.getElementById("generateAppBtn");

if (generateAppBtn) {
    generateAppBtn.addEventListener("click", () => {
        const name = document.getElementById("appName").value.trim();
        const subject = document.getElementById("appSubject").value.trim();
        const details = document.getElementById("appDetails").value.trim();

        const result = document.getElementById("applicationResult");

        result.replaceChildren();

        if (!name || !subject || !details) {
            result.textContent =
                "Please complete all application fields.";
            return;
        }

        const application = document.createElement("div");

        application.style.background = "#f4f7fb";
        application.style.padding = "18px";
        application.style.borderRadius = "9px";
        application.style.marginTop = "15px";
        application.style.color = "#172b45";
        application.style.whiteSpace = "pre-wrap";
        application.style.lineHeight = "1.8";

        application.textContent =
`To,
The Concerned Authority,
SZABIST Islamabad
Subject: ${subject}
Respected Sir/Madam,
I am ${name}.
${details}
I kindly request you to consider my application.
Thank you.
Regards,
${name}`;

        const copyButton = document.createElement("button");

        copyButton.className = "primary-btn";
        copyButton.style.marginTop = "12px";
        copyButton.textContent = "Copy Application";

        copyButton.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(
                    application.textContent
                );

                copyButton.textContent = "Copied!";

            } catch {
                copyButton.textContent = "Copy not available";
            }
        });

        result.append(application, copyButton);
    });
}

// ==========================================
// RECORD MANAGEMENT
// ==========================================
function displayRecords() {
    const container = document.getElementById("recordList");

    if (!container) return;

    const records = JSON.parse(
        localStorage.getItem("szabistRecords") || "[]"
    );

    container.replaceChildren();

    records.forEach((record, index) => {
        const card = document.createElement("div");

        card.style.padding = "15px";
        card.style.marginTop = "12px";
        card.style.border = "1px solid #e3eaf2";
        card.style.borderRadius = "9px";

        const title = document.createElement("strong");

        title.textContent = record.title;
        title.style.display = "block";
        title.style.color = "#174b87";
        title.style.marginBottom = "8px";

        const details = document.createElement("p");

        details.textContent = record.details;
        details.style.fontSize = "12px";
        details.style.whiteSpace = "pre-wrap";

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.style.marginTop = "10px";
        deleteButton.style.padding = "7px 12px";
        deleteButton.style.border = "0";
        deleteButton.style.borderRadius = "6px";
        deleteButton.style.background = "#fce9e9";
        deleteButton.style.color = "#a52d2d";

        deleteButton.addEventListener("click", () => {
            const updated = JSON.parse(
                localStorage.getItem("szabistRecords") || "[]"
            );

            updated.splice(index, 1);

            localStorage.setItem(
                "szabistRecords",
                JSON.stringify(updated)
            );

            displayRecords();
        });

        card.append(title, details, deleteButton);
        container.appendChild(card);
    });
}

const saveRecordBtn = document.getElementById("saveRecordBtn");

if (saveRecordBtn) {
    saveRecordBtn.addEventListener("click", () => {
        const title = document.getElementById("recordTitle").value.trim();

        const details = document.getElementById("recordDetails").value.trim();

        if (!title || !details) {
            alert("Please enter record title and details.");
            return;
        }

        const records = JSON.parse(
            localStorage.getItem("szabistRecords") || "[]"
        );

        records.push({
            title,
            details,
            date: new Date().toLocaleString()
        });

        localStorage.setItem(
            "szabistRecords",
            JSON.stringify(records)
        );

        document.getElementById("recordTitle").value = "";
        document.getElementById("recordDetails").value = "";

        displayRecords();
    });
}

// ==========================================
// INITIALIZE
// ==========================================
displayQueryHistory();
displayRecords();
