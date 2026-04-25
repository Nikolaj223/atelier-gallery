(function () {
  const UI = window.AtelierUI;
  const Vault = window.AtelierVault;
  const SESSION_KEY = "atelier-marea-session-v1";

  function readSession() {
    try {
      const raw = window.sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function writeSession(account) {
    const session = account
      ? {
          id: account.id,
          role: account.role,
          name: account.name,
          email: account.email
        }
      : null;

    try {
      if (session) {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        window.sessionStorage.removeItem(SESSION_KEY);
      }
    } catch (error) {
      return;
    }
  }

  function currentAccount() {
    const session = readSession();
    if (!session) {
      return null;
    }

    const state = Vault.snapshot();
    const account = state.accounts.find(function (entry) {
      return entry.id === session.id;
    });

    if (!account) {
      writeSession(null);
      return null;
    }

    return account;
  }

  function signIn(email, password, role) {
    const state = Vault.snapshot();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const account = state.accounts.find(function (entry) {
      const roleMatches = role ? entry.role === role : true;
      return entry.email.toLowerCase() === normalizedEmail && entry.password === password && roleMatches;
    });

    if (!account) {
      return {
        ok: false,
        message: "Неверный e-mail или пароль."
      };
    }

    writeSession(account);
    return {
      ok: true,
      account
    };
  }

  async function registerBuyer(payload) {
    const name = String(payload.name || "").trim();
    const email = String(payload.email || "").trim().toLowerCase();
    const password = String(payload.password || "");
    const phone = String(payload.phone || "").trim();
    const city = String(payload.city || "").trim();

    if (name.length < 2 || !email.includes("@") || password.length < 6 || phone.length < 6) {
      return {
        ok: false,
        message: "Укажите имя, телефон, корректный e-mail и пароль от 6 символов."
      };
    }

    const result = await Vault.createAccount({
      id: UI.createId("account"),
      role: "buyer",
      name,
      email,
      password,
      phone,
      city,
      createdAt: new Date().toISOString()
    });

    if (result.ok) {
      writeSession(result.account);
    }

    return result;
  }

  function signOut() {
    writeSession(null);
  }

  function isAdmin() {
    const account = currentAccount();
    return Boolean(account && account.role === "admin");
  }

  window.AtelierSession = {
    SESSION_KEY,
    currentAccount,
    signIn,
    registerBuyer,
    signOut,
    isAdmin
  };
})();
