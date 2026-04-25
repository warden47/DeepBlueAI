const Config = {
  api_keys: [],
  base_url: 'https://generativelanguage.googleapis.com/v1beta/',
  model: 'gemini-2.5-flash',
  systemPrompt: '',

  async load() {
    try {
      const resp = await fetch('../config.json');
      if (!resp.ok) throw new Error('config.json not found');
      const data = await resp.json();
      if (Array.isArray(data.api_keys)) {
        this.api_keys = data.api_keys;
      } else if (data.api_key) {
        this.api_keys = [data.api_key];
      } else {
        throw new Error('No API keys in config');
      }
      this.base_url = data.base_url || this.base_url;
      this.model = data.model || this.model;
      if (!this.base_url.endsWith('/')) this.base_url += '/';
    } catch (e) {
      console.error(e);
      showToast('Config error: ' + e.message);
    }
  },

  async loadSystemPrompt() {
    try {
      const resp = await fetch('../system-prompt.txt');
      if (!resp.ok) throw new Error('system-prompt.txt missing');
      let raw = await resp.text();
      this.systemPrompt = raw.trim();
      const instruction = "Structure your responses into three sections: **Introduction**, **Body**, **Conclusion/Summary**. Use **bold** for headings.";
      this.systemPrompt = instruction + "\n\n" + this.systemPrompt;
    } catch (e) {
      console.error(e);
      showToast('System prompt error: ' + e.message);
    }
  }
};
