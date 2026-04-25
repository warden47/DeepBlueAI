Absolutely! Below is a complete, ready‑to‑use README.md for your DeepBlue AI repository. It explains the project, features, local setup, secure online deployment, and file structure – perfect for GitHub visitors.

```markdown
# 🌊 DeepBlue AI – Private Gemini Chat

A beautifully designed, iPhone‑inspired chat interface for Google Gemini, with end‑to‑end encrypted local storage, per‑user history, and a secure serverless proxy so your API key never leaves the server.

**Live demo:** *(add your Vercel URL here after deployment)*

---

## ✨ Features

- 🔐 **Login/Register** – hashed passwords, persistent session
- ⚠️ **Disclaimer screen** – one‑time acceptance required
- 💬 **ChatGPT‑like UI** – dark/light mode, responsive, iPhone rounded corners
- 📚 **Sidebar History** – multiple conversations, rename, delete, merge
- 👍 **Message reactions**
- 📋 **Copy code** button on all code blocks
- ✨ **Full Markdown** + syntax highlighting (Prism.js)
- 🧠 **Three‑section AI responses** (Introduction, Body, Conclusion)
- 🚀 **Secure API proxy** – API key stored only on the server (Vercel)
- 💧 **Water ripple** typing indicator & button effects
- 📱 **Mobile‑first responsive design**

---

## 🧱 Tech Stack

| Layer          | Technology                                      |
|----------------|-------------------------------------------------|
| Frontend       | HTML5, CSS3, Vanilla JavaScript                 |
| Markdown       | [marked.js](https://marked.js.org/)             |
| Syntax highlight| [Prism.js](https://prismjs.com/)                |
| Backend (proxy)| [Vercel Serverless Function](https://vercel.com)|
| AI API         | [Google Generative Language API](https://ai.google.dev/) (Gemini 2.5 Flash) |

---

## 📁 Project Structure

```

deepblue-ai/
├── index.html          # main chat page
├── login.html          # authentication page
├── warning.html        # disclaimer / terms page
├── system-prompt.txt   # AI personality instructions (public)
│
├── js/
│   ├── auth.js         # user registration, login, session management
│   ├── chat.js         # chat logic, history, reactions, merge, API calls via proxy
│   ├── config.js       # loads system prompt & model config (no secrets!)
│   └── ui.js           # theme toggle, toast, water ripple, typing indicator
│
├── api/
│   └── proxy.js        # Vercel serverless function (holds the secret API key)
│
└── README.md

```

---

## 🚀 Getting Started (Local Development)

### Prerequisites
- A modern browser
- Python 3 (for a simple local server) or `npx serve`

### 1. Clone the repository
```bash
git clone https://github.com/warden47/DeepBlueAI.git
cd DeepBlueAI
```

2. Run a local server

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

Note: During local development, the proxy function is not active. For local testing with a live Gemini key, you can temporarily modify js/chat.js to call the Gemini API directly (like the old sendToAI that uses config.json). Never commit that version!

3. (Optional) Use a real key locally

Create a config.json in the root with:

```json
{
  "api_key": "your-gemini-key",
  "model": "gemini-2.5-flash"
}
```

And switch chat.js back to the direct‑call sendToAI. Again, do not commit config.json.

---

🌐 Deploy to Production (Secure)

This project is designed for Vercel to keep your Gemini API key safe.

Step 1: Push to GitHub

Make sure config.json is NOT committed. The .gitignore file should include:

```
config.json
.env
```

Step 2: Import to Vercel

1. Go to vercel.com, sign up with GitHub.
2. Click New Project → import your DeepBlueAI repository.
3. Vercel will detect the api/ folder and deploy both static files and the serverless function.

Step 3: Set Environment Variable

In your Vercel project dashboard:

· Go to Settings → Environment Variables
· Add:
  · Key: GEMINI_API_KEY
  · Value: your actual Gemini API key
· Redeploy (if necessary).

How it works

All frontend API calls go to api/proxy.js (relative path /api/proxy).
The proxy reads the key from process.env.GEMINI_API_KEY, forwards the request to Google, and returns the response.
Your key never reaches the browser. 🔒

---

🔐 Security Notes

· API key: stored only on Vercel, never in client code.
· User data: all messages and user credentials are saved in localStorage (browser only). Nothing is uploaded to any server.
· Passwords: hashed with SHA‑256 before storing.
· Disclaimer: users must accept terms before chatting.

---

📸 Screenshots

(Add screenshots of login, warning, and chat interface here)

---

📝 License

This project is open‑source under the MIT License.
Feel free to use, modify, and share.

---

🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you’d like to change.

---

Made with ❤️ by Your Name

```

---

### ✅ To Do After Adding README

1. **Replace** the live demo URL with your actual Vercel link.
2. **Add screenshots** – upload them to the repo and link in the README.
3. **Create a LICENSE file** (choose MIT from GitHub’s template if you wish).
4. Commit and push:

```bash
git add README.md
git commit -m "Add project README"
git push

