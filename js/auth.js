const Auth = {
  currentUser: null,

  async sha256(message) {
    const msgUint8 = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  },

  loadUsers() {
    const stored = localStorage.getItem('deepblue_users');
    return stored ? JSON.parse(stored) : {};
  },

  saveUsers(users) {
    localStorage.setItem('deepblue_users', JSON.stringify(users));
  },

  validatePassword(pw) {
    if (pw.length < 6) return 'Password must be at least 6 characters.';
    if (!/[a-zA-Z]/.test(pw) || !/[0-9]/.test(pw)) return 'Password must contain letters and numbers.';
    return null;
  },

  async register(username, password) {
    const users = this.loadUsers();
    if (users[username]) throw new Error('Username already exists.');
    const err = this.validatePassword(password);
    if (err) throw new Error(err);
    const hash = await this.sha256(password);
    users[username] = { password: hash };
    this.saveUsers(users);
    this.setSession(username);
    this.redirectAfterAuth();
  },

  async login(username, password) {
    const users = this.loadUsers();
    const user = users[username];
    if (!user) throw new Error('User not found.');
    const hash = await this.sha256(password);
    if (user.password !== hash) throw new Error('Incorrect password.');
    this.setSession(username);
    this.redirectAfterAuth();
  },

  setSession(username) {
    this.currentUser = username;
    localStorage.setItem('deepblue_currentUser', username);
  },

  // Ensure currentUser is loaded from localStorage if not already set
  getCurrentUser() {
    if (!this.currentUser) {
      this.currentUser = localStorage.getItem('deepblue_currentUser');
    }
    return this.currentUser;
  },

  acceptDisclaimer() {
    const username = this.getCurrentUser();
    if (username) {
      localStorage.setItem('deepblue_disclaimer_' + username, 'accepted');
    }
  },

  isDisclaimerAccepted() {
    const username = this.getCurrentUser();
    return username ? localStorage.getItem('deepblue_disclaimer_' + username) === 'accepted' : false;
  },

  redirectAfterAuth() {
    const username = this.getCurrentUser();
    if (!username) return;
    if (this.isDisclaimerAccepted()) {
      window.location.href = 'index.html';
    } else {
      window.location.href = 'warning.html';
    }
  },

  redirectToTarget(targetPage) {
    const savedUser = localStorage.getItem('deepblue_currentUser');
    if (!savedUser) {
      if (targetPage !== 'login.html') window.location.href = 'login.html';
      return;
    }
    this.currentUser = savedUser;
    if (!this.isDisclaimerAccepted() && targetPage !== 'warning.html') {
      window.location.href = 'warning.html';
      return;
    }
    // If already authenticated and on login/warning, go to index
    if (targetPage === 'login.html' || targetPage === 'warning.html') {
      if (this.isDisclaimerAccepted()) {
        window.location.href = 'index.html';
      }
    }
  },

  logout() {
    localStorage.removeItem('deepblue_currentUser');
    this.currentUser = null;
    window.location.href = 'login.html';
  }
};
