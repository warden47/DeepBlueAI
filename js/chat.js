// Chat state
let currentChatId = null;
let chatHistory = {};
let conversationHistory = [];
let mergeMode = false;
let selectedChats = new Set();
const HISTORY_KEY_PREFIX = 'deepblue_history_';

// DOM references
const messagesContainer = document.getElementById('messagesContainer');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const chatTitle = document.getElementById('chatTitle');
const sidebar = document.getElementById('sidebar');
const historyListDiv = document.getElementById('historyList');
const newChatBtn = document.getElementById('newChatBtn');
const logoutBtn = document.getElementById('logoutBtn');
const toggleSidebar = document.getElementById('toggleSidebar');
const currentUserLabel = document.getElementById('currentUserLabel');
const themeToggle = document.getElementById('themeToggle');
const mergeChatsBtn = document.getElementById('mergeChatsBtn');
const cancelMergeBtn = document.getElementById('cancelMergeBtn');
const confirmMergeBtn = document.getElementById('confirmMergeBtn');
const mergeActions = document.getElementById('mergeActions');

// ── Markdown renderer with copy button ─────────────────
const renderer = new marked.Renderer();
renderer.code = function ({ text, lang }) {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `
    <div class="code-block">
      <div class="code-header">
        <span>${lang || 'code'}</span>
        <button class="copy-btn">📋 Copy</button>
      </div>
      <pre><code class="${lang ? 'language-' + lang : ''}">${escaped}</code></pre>
    </div>`;
};
marked.setOptions({ breaks: true, gfm: true, renderer });

function getStorageKey() {
  return HISTORY_KEY_PREFIX + (Auth.currentUser || 'guest');
}

function loadUserHistory() {
  const stored = localStorage.getItem(getStorageKey());
  if (stored) {
    try { chatHistory = JSON.parse(stored); } catch(e) { chatHistory = {}; }
  } else {
    chatHistory = {};
  }
}

function saveUserHistory() {
  localStorage.setItem(getStorageKey(), JSON.stringify(chatHistory));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

function createNewChat(title = 'New Chat') {
  const id = generateId();
  chatHistory[id] = {
    id,
    title,
    messages: [],
    lastUpdated: Date.now()
  };
  saveUserHistory();
  return id;
}

function startNewChat() {
  if (currentChatId && conversationHistory.length > 1) saveCurrentChat();
  const id = createNewChat();
  switchChat(id);
}

function switchChat(chatId) {
  if (currentChatId === chatId) return;
  if (currentChatId) saveCurrentChat();
  currentChatId = chatId;
  const chat = chatHistory[chatId];
  if (!chat) {
    startNewChat();
    return;
  }
  conversationHistory = chat.messages.map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));
  chatTitle.textContent = chat.title;
  renderMessages(chat.messages);
  updateSidebar();
}

function saveCurrentChat() {
  if (!currentChatId || !chatHistory[currentChatId]) return;
  const chat = chatHistory[currentChatId];
  const uiMessages = [];
  conversationHistory.forEach(turn => {
    if (turn.role === 'user' || turn.role === 'model') {
      uiMessages.push({
        id: generateId(),
        role: turn.role === 'user' ? 'user' : 'assistant',
        content: turn.parts[0].text,
        timestamp: Date.now(),
        reaction: false
      });
    }
  });
  if (chat.messages && chat.messages.length) {
    for (let i = 0; i < uiMessages.length; i++) {
      if (i < chat.messages.length) {
        uiMessages[i].id = chat.messages[i].id;
        uiMessages[i].reaction = chat.messages[i].reaction || false;
      }
    }
  }
  chat.messages = uiMessages;
  chat.lastUpdated = Date.now();
  if (chat.title === 'New Chat' && uiMessages.length > 0) {
    const firstUser = uiMessages.find(m => m.role === 'user');
    if (firstUser) {
      chat.title = firstUser.content.slice(0, 50) + (firstUser.content.length > 50 ? '...' : '');
      chatTitle.textContent = chat.title;
    }
  }
  saveUserHistory();
}

function renderMessages(msgs) {
  messagesContainer.innerHTML = '';
  if (msgs && msgs.length) {
    msgs.forEach(msg => addMessageToUI(msg));
  }
}

function addMessageToUI(msg) {
  const div = document.createElement('div');
  div.className = `message ${msg.role}`;
  div.dataset.id = msg.id;
  let contentHtml;
  if (msg.role === 'assistant') {
    contentHtml = marked.parse(msg.content);
  } else {
    contentHtml = escapeHtml(msg.content);
  }
  const reactionEmoji = msg.reaction ? '👍' : '👍';
  div.innerHTML = `<div class="content">${contentHtml}</div>
                   <button class="reaction-btn ${msg.reaction ? 'reacted' : ''}" data-id="${msg.id}">${reactionEmoji}</button>`;
  messagesContainer.appendChild(div);
  div.querySelectorAll('pre code').forEach(block => Prism.highlightElement(block));
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Reactions + copy button delegation
messagesContainer.addEventListener('click', function(e) {
  if (e.target.classList.contains('reaction-btn')) {
    const msgId = e.target.dataset.id;
    if (!currentChatId || !chatHistory[currentChatId]) return;
    const msg = chatHistory[currentChatId].messages.find(m => m.id === msgId);
    if (msg) {
      msg.reaction = !msg.reaction;
      e.target.classList.toggle('reacted', msg.reaction);
      saveUserHistory();
    }
  }
  if (e.target.classList.contains('copy-btn')) {
    const code = e.target.closest('.code-block')?.querySelector('code')?.innerText;
    if (code) {
      navigator.clipboard.writeText(code).then(() => showToast('Copied!'));
    }
  }
});

// ── API fallback call ─────────────────────────────────
async function sendToAI(userText) {
  if (!Config.api_keys.length) throw new Error('No API keys.');
  conversationHistory.push({ role: "user", parts: [{ text: userText }] });
  const body = {
    system_instruction: { parts: [{ text: Config.systemPrompt }] },
    contents: conversationHistory,
    generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
  };
  let lastError;
  for (const key of Config.api_keys) {
    try {
      const endpoint = `${Config.base_url}models/${Config.model}:generateContent?key=${encodeURIComponent(key)}`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `HTTP ${resp.status}`);
      }
      const data = await resp.json();
      const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!aiText) throw new Error('Empty response');
      conversationHistory.push({ role: "model", parts: [{ text: aiText }] });
      return aiText;
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error('All keys failed: ' + lastError?.message);
}

async function handleSend() {
  const text = userInput.value.trim();
  if (!text) return;
  userInput.disabled = true;
  sendBtn.disabled = true;
  const userMsg = { id: generateId(), role: 'user', content: text, timestamp: Date.now(), reaction: false };
  if (currentChatId && chatHistory[currentChatId]) {
    chatHistory[currentChatId].messages.push(userMsg);
  }
  addMessageToUI(userMsg);
  userInput.value = '';
  userInput.style.height = 'auto';
  showWaterTyping();
  try {
    const reply = await sendToAI(text);
    hideWaterTyping();
    const aiMsg = { id: generateId(), role: 'assistant', content: reply, timestamp: Date.now(), reaction: false };
    if (currentChatId && chatHistory[currentChatId]) {
      chatHistory[currentChatId].messages.push(aiMsg);
    }
    addMessageToUI(aiMsg);
    saveCurrentChat();
    updateSidebar();
  } catch (err) {
    hideWaterTyping();
    const errorMsg = { id: generateId(), role: 'assistant', content: `⚠️ ${err.message}`, timestamp: Date.now(), reaction: false };
    if (currentChatId && chatHistory[currentChatId]) {
      chatHistory[currentChatId].messages.push(errorMsg);
    }
    addMessageToUI(errorMsg);
    conversationHistory.pop();
    showToast('Error: ' + err.message);
  } finally {
    userInput.disabled = false;
    sendBtn.disabled = false;
    userInput.focus();
  }
}

// ── Sidebar management ────────────────────────────────
function updateSidebar() {
  historyListDiv.innerHTML = '';
  const sorted = Object.values(chatHistory).sort((a,b) => b.lastUpdated - a.lastUpdated);
  if (sorted.length === 0) {
    historyListDiv.innerHTML = '<div style="padding:20px;color:var(--subtext-dark);">No conversations yet.</div>';
    return;
  }
  sorted.forEach(chat => {
    const div = document.createElement('div');
    div.className = 'history-item' + (chat.id === currentChatId ? ' active' : '');
    div.dataset.chatId = chat.id;
    if (mergeMode) {
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = selectedChats.has(chat.id);
      checkbox.addEventListener('change', (e) => {
        e.stopPropagation();
        if (e.target.checked) selectedChats.add(chat.id);
        else selectedChats.delete(chat.id);
        updateMergeUI();
      });
      div.appendChild(checkbox);
    }
    div.innerHTML += `
      <span class="title">${escapeHtml(chat.title)}</span>
      <div class="actions">
        <button class="rename-btn">✏️</button>
        <button class="delete-btn">🗑️</button>
      </div>`;
    if (!mergeMode) {
      div.querySelector('.title').addEventListener('click', () => switchChat(chat.id));
      div.querySelector('.rename-btn').addEventListener('click', (e) => { e.stopPropagation(); renameChat(chat.id); });
      div.querySelector('.delete-btn').addEventListener('click', (e) => { e.stopPropagation(); deleteChat(chat.id); });
    }
    historyListDiv.appendChild(div);
  });
}

function renameChat(chatId) {
  const newTitle = prompt('New title:', chatHistory[chatId].title);
  if (newTitle && newTitle.trim()) {
    chatHistory[chatId].title = newTitle.trim();
    saveUserHistory();
    if (currentChatId === chatId) chatTitle.textContent = newTitle.trim();
    updateSidebar();
  }
}

function deleteChat(chatId) {
  if (!confirm('Delete this conversation?')) return;
  if (currentChatId === chatId) startNewChat();
  delete chatHistory[chatId];
  saveUserHistory();
  updateSidebar();
}

// Merge logic
function enterMergeMode() {
  mergeMode = true;
  selectedChats.clear();
  mergeActions.style.display = 'block';
  updateMergeUI();
  updateSidebar();
}
function exitMergeMode() {
  mergeMode = false;
  selectedChats.clear();
  mergeActions.style.display = 'none';
  updateSidebar();
}
function updateMergeUI() {
  confirmMergeBtn.disabled = selectedChats.size !== 2;
  confirmMergeBtn.textContent = `Merge Selected (${selectedChats.size})`;
}
async function performMerge() {
  if (selectedChats.size !== 2) return;
  const ids = Array.from(selectedChats);
  const mergedMsgs = [...chatHistory[ids[0]].messages, ...chatHistory[ids[1]].messages]
    .sort((a,b) => a.timestamp - b.timestamp);
  const newId = createNewChat('Merged Chat');
  chatHistory[newId].messages = mergedMsgs;
  chatHistory[newId].lastUpdated = Date.now();
  delete chatHistory[ids[0]];
  delete chatHistory[ids[1]];
  saveUserHistory();
  exitMergeMode();
  switchChat(newId);
  updateSidebar();
  showToast('Chats merged!');
}

// Event listeners
sendBtn.addEventListener('click', handleSend);
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
});
userInput.addEventListener('input', () => {
  userInput.style.height = 'auto';
  userInput.style.height = Math.min(userInput.scrollHeight, 120) + 'px';
});
newChatBtn.addEventListener('click', startNewChat);
logoutBtn.addEventListener('click', () => Auth.logout());
toggleSidebar.addEventListener('click', () => {
  sidebar.classList.toggle('open');
});
themeToggle.addEventListener('click', toggleTheme);
mergeChatsBtn.addEventListener('click', enterMergeMode);
cancelMergeBtn.addEventListener('click', exitMergeMode);
confirmMergeBtn.addEventListener('click', performMerge);

// Close sidebar on outside click (mobile)
document.addEventListener('click', (e) => {
  if (window.innerWidth <= 768 && sidebar.classList.contains('open') &&
      !sidebar.contains(e.target) && e.target !== toggleSidebar) {
    sidebar.classList.remove('open');
  }
});

// Initialization
(async function init() {
  const user = localStorage.getItem('deepblue_currentUser');
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  Auth.currentUser = user;
  if (!Auth.isDisclaimerAccepted()) {
    window.location.href = 'warning.html';
    return;
  }
  currentUserLabel.textContent = `👤 ${user}`;
  await Config.load();
  await Config.loadSystemPrompt();
  loadUserHistory();
  if (Object.keys(chatHistory).length === 0) {
    startNewChat();
  } else {
    const sorted = Object.values(chatHistory).sort((a,b) => b.lastUpdated - a.lastUpdated);
    switchChat(sorted[0].id);
  }
  sendBtn.disabled = false;
})();
