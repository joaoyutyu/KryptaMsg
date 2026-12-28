// Configure estes dois valores com a URL do projeto e a chave anon/public do Supabase.
const SUPABASE_URL = "https://opbcgspoznvflzublycf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_SmB5JdcSX1x9raCsrSTVCw_inAWduxv";
const EMAIL_CONFIRMATION_TIMEOUT = 24 * 60 * 60 * 1000; // 24 horas

const PUBLIC_ID_PATTERN = /^KM-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
const MAX_MESSAGE_LENGTH = 1000;
const MAX_AUDIO_MS = 30000;
const MAX_AUDIO_BYTES = 524272;
const SYNC_INTERVAL_MS = 30 * 1000;
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const AVATAR_OPTIONS = [
  { id: "fox", name: "Raposa", glyph: "🦊" },
  { id: "owl", name: "Coruja", glyph: "🦉" },
  { id: "wolf", name: "Lobo", glyph: "🐺" },
  { id: "cat", name: "Gato", glyph: "🐱" },
  { id: "bear", name: "Urso", glyph: "🐻" },
  { id: "panther", name: "Pantera", glyph: "🐆" },
  { id: "tiger", name: "Tigre", glyph: "🐯" },
  { id: "falcon", name: "Falcão", glyph: "🦅" },
  { id: "octopus", name: "Polvo", glyph: "🐙" },
  { id: "rabbit", name: "Coelho", glyph: "🐰" },
];
const MESSAGE_EMOJIS = ["🙂", "😂", "😍", "👍", "❤️", "🎉", "🙏", "✨", "👋", "🔒", "😅", "🤔"];
const elements = {
  authScreen: document.querySelector("#auth-screen"),
  appScreen: document.querySelector("#app-screen"),
  authForm: document.querySelector("#auth-form"),
  authName: document.querySelector("#auth-name"),
  authEmail: document.querySelector("#auth-email"),
  authCode: document.querySelector("#auth-code"),
  codeField: document.querySelector("#code-field"),
  nameField: document.querySelector("#name-field"),
  authSubmit: document.querySelector("#auth-submit"),
  authResend: document.querySelector("#auth-resend"),
  authChangeEmail: document.querySelector("#auth-change-email"),
  loginTab: document.querySelector("#login-tab"),
  signupTab: document.querySelector("#signup-tab"),
  authNotice: document.querySelector("#auth-notice"),
  searchForm: document.querySelector("#search-form"),
  contactPublicId: document.querySelector("#contact-phone"),
  sidebarNotice: document.querySelector("#sidebar-notice"),
  conversationList: document.querySelector("#conversation-list"),
  conversationCount: document.querySelector("#conversation-count"),
  emptyChat: document.querySelector("#empty-chat"),
  activeChat: document.querySelector("#active-chat"),
  chatPanel: document.querySelector("#chat-panel"),
  chatBack: document.querySelector("#chat-back"),
  chatAvatar: document.querySelector("#chat-avatar"),
  chatAvatarPresenceDot: document.querySelector("#chat-avatar-presence-dot"),
  chatContactName: document.querySelector("#chat-contact-name"),
  chatContactPublicId: document.querySelector("#chat-contact-phone"),
  chatPresence: document.querySelector("#chat-presence"),
  chatKeyFingerprint: document.querySelector("#chat-key-fingerprint"),
  chatBlockToggle: document.querySelector("#chat-block-toggle"),
  chatBlockNotice: document.querySelector("#chat-block-notice"),
  realtimeIndicator: document.querySelector("#realtime-indicator"),
  messageList: document.querySelector("#message-list"),
  messageForm: document.querySelector("#message-form"),
  messageInput: document.querySelector("#message-input"),
  messageSubmit: document.querySelector("#message-submit"),
  characterCount: document.querySelector("#character-count"),
  emojiToggle: document.querySelector("#emoji-toggle"),
  emojiPicker: document.querySelector("#emoji-picker"),
  audioRecord: document.querySelector("#audio-record"),
  audioTimer: document.querySelector("#audio-timer"),
  appToast: document.querySelector("#app-toast"),
  profileOpen: document.querySelector("#profile-open"),
  profileInitial: document.querySelector("#profile-initial"),
  profileHeaderPresenceDot: document.querySelector("#profile-header-presence-dot"),
  profileModal: document.querySelector("#profile-modal"),
  profileClose: document.querySelector("#profile-close"),
  profileModalInitial: document.querySelector("#profile-modal-initial"),
  profileModalPresenceDot: document.querySelector("#profile-modal-presence-dot"),
  profileDisplayName: document.querySelector("#profile-display-name"),
  profilePublicId: document.querySelector("#profile-display-phone"),
  profilePresence: document.querySelector("#profile-presence"),
  profileCopyId: document.querySelector("#profile-copy-id"),
  profileForm: document.querySelector("#profile-form"),
  profileName: document.querySelector("#profile-name"),
  profileAvatarPicker: document.querySelector("#profile-avatar-picker"),
  profileNotice: document.querySelector("#profile-notice"),
  syncContacts: document.querySelector("#sync-contacts"),
  clearSavedContacts: document.querySelector("#clear-saved-contacts"),
  blockedList: document.querySelector("#blocked-list"),
  signOut: document.querySelector("#sign-out"),
};

let supabaseClient = null;
let authMode = "login";
let authStage = "email";
let pendingOtpEmail = "";
let pendingOtpName = "";
let currentUser = null;
let currentProfile = null;
let currentKeyPair = null;
let activeConversationId = null;
let activeConversation = null;
let activeContact = null;
let activeEncryptionKey = null;
let activeBlockStatus = null;
let realtimeChannel = null;
let messageEventsChannel = null;
let presenceChannel = null;
let sessionChannel = null;
let activeSessionId = null;
let sessionCheckInProgress = null;
let sessionTerminationInProgress = null;
let onlineUserIds = new Set();
let messageById = new Map();
let messageStatusById = new Map();
let keyRecoveryWarning = "";
let keyRecoveryWarningIsError = false;
let presenceNotice = "";
let conversationOpenSequence = 0;
let selectedAvatarId = AVATAR_OPTIONS[0].id;
let profileNativeFullscreenRequested = false;
let toastTimeout = 0;
let pendingNotificationCount = 0;
let localDatabase = null;
let syncInProgress = null;
let contactsSyncPending = false;
let audioDatabase = null;
let audioRecorder = null;
let audioStream = null;
let audioTimer = null;
let recordingStarted = 0;
let audioObjectUrls = [];

const MESSAGE_UNAVAILABLE = "[Mensagem criptografada indisponível neste dispositivo]";
const KEY_STORAGE_PREFIX = "zaptexto.ecdh.p256.v1:";
const SESSION_STORAGE_PREFIX = "kryptamsg.active-session.v1:";

function idbRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function idbTransaction(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error || new Error("Falha ao salvar no dispositivo."));
    transaction.onerror = () => {};
  });
}

async function openAudioDatabase() {
  if (audioDatabase) return audioDatabase;
  const request = indexedDB.open("kryptamsg_audio_cache", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("audio", { keyPath: ["owner", "id"] });
  audioDatabase = await idbRequest(request);
  audioDatabase.onversionchange = () => { audioDatabase.close(); audioDatabase = null; };
  return audioDatabase;
}

async function getAudio(id) {
  const db = await openAudioDatabase();
  return idbRequest(db.transaction("audio").objectStore("audio").get([currentUser.id, id]));
}

async function putAudio(id, blob, encryptedBlob = null, owner = currentUser.id) {
  const db = await openAudioDatabase();
  const transaction = db.transaction("audio", "readwrite");
  const done = idbTransaction(transaction);
  transaction.objectStore("audio").put({ owner, id, blob, encryptedBlob });
  await done;
}

async function removeAudio(id, owner = currentUser.id) {
  const db = await openAudioDatabase();
  const transaction = db.transaction("audio", "readwrite");
  const done = idbTransaction(transaction);
  transaction.objectStore("audio").delete([owner, id]);
  await done;
}

async function openLocalDatabase() {
  if (localDatabase) return localDatabase;
  const request = indexedDB.open("kryptamsg-local", 1);
  request.onupgradeneeded = () => {
    const db = request.result;
    const messages = db.createObjectStore("messages", { keyPath: ["owner", "id"] });
    messages.createIndex("conversation", ["owner", "conversation_id"]);
    messages.createIndex("owner", "owner");
    db.createObjectStore("conversations", { keyPath: ["owner", "id"] });
    db.createObjectStore("ignored", { keyPath: ["owner", "id"] });
  };
  localDatabase = await idbRequest(request);
  localDatabase.onversionchange = () => { localDatabase.close(); localDatabase = null; };
  if (navigator.storage && navigator.storage.persist) {
    await navigator.storage.persist();
  }
  return localDatabase;
}

async function localGet(storeName, id) {
  const db = await openLocalDatabase();
  return idbRequest(db.transaction(storeName).objectStore(storeName).get([currentUser.id, id]));
}

async function localMessages(conversationId) {
  const db = await openLocalDatabase();
  return idbRequest(db.transaction("messages").objectStore("messages")
    .index("conversation").getAll([currentUser.id, conversationId]));
}

async function localOwnerMessages() {
  const db = await openLocalDatabase();
  return idbRequest(db.transaction("messages").objectStore("messages")
    .index("owner").getAll(currentUser.id));
}

async function saveLocalMessage(message, revealConversation = false, owner = currentUser.id) {
  const db = await openLocalDatabase();
  const transaction = db.transaction(["messages", "ignored", "conversations"], "readwrite");
  const done = idbTransaction(transaction);
  const key = [owner, message.id];
  const ignored = await idbRequest(transaction.objectStore("ignored").get(key));
  const store = transaction.objectStore("messages");
  const existing = await idbRequest(store.get(key));
  if (!ignored && !existing) {
    store.put({ ...message, owner });
    if (revealConversation) {
      transaction.objectStore("conversations").put({ owner, id: message.conversation_id, hidden: false });
    }
  }
  await done;
  return !ignored && !existing;
}

async function updateLocalMessage(message) {
  const db = await openLocalDatabase();
  const transaction = db.transaction("messages", "readwrite");
  const done = idbTransaction(transaction);
  const store = transaction.objectStore("messages");
  const existing = await idbRequest(store.get([currentUser.id, message.id]));
  if (existing) {
    store.put({ ...message, owner: currentUser.id });
  }
  await done;
}

async function hideLocalConversation(conversationId) {
  const db = await openLocalDatabase();
  const transaction = db.transaction(["messages", "ignored", "conversations"], "readwrite");
  const done = idbTransaction(transaction);
  const owner = currentUser.id;
  const store = transaction.objectStore("messages");
  const messages = await idbRequest(store.index("conversation").getAll([owner, conversationId]));
  for (const message of messages) {
    transaction.objectStore("ignored").put({ owner, id: message.id });
    store.delete([owner, message.id]);
  }
  transaction.objectStore("conversations").put({ owner, id: conversationId, hidden: true });
  await done;
}

async function removeLocalMessage(id) {
  const db = await openLocalDatabase();
  const transaction = db.transaction(["messages", "ignored"], "readwrite");
  const done = idbTransaction(transaction);
  transaction.objectStore("ignored").put({ owner: currentUser.id, id });
  transaction.objectStore("messages").delete([currentUser.id, id]);
  await done;
}

function setNotice(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function showToast(message) {
  elements.appToast.textContent = message;
  elements.appToast.classList.add("is-visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    elements.appToast.classList.remove("is-visible");
  }, 4200);
}

function getAnimalAvatar(avatarId) {
  return AVATAR_OPTIONS.find((avatar) => avatar.id === avatarId) || AVATAR_OPTIONS[0];
}

function createAnimalAvatar(avatarId) {
  const avatar = getAnimalAvatar(avatarId);
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("viewBox", "0 0 48 48");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("animal-avatar-svg");

  const glyph = document.createElementNS(SVG_NAMESPACE, "text");
  glyph.setAttribute("x", "24");
  glyph.setAttribute("y", "25");
  glyph.setAttribute("text-anchor", "middle");
  glyph.setAttribute("dominant-baseline", "central");
  glyph.textContent = avatar.glyph;
  svg.append(glyph);
  return svg;
}

function setAnimalAvatar(element, avatarId) {
  const avatar = getAnimalAvatar(avatarId);
  element.dataset.avatarId = avatar.id;
  element.setAttribute("aria-label", avatar.name);
  element.replaceChildren(createAnimalAvatar(avatar.id));
}

function selectProfileAvatar(avatarId) {
  selectedAvatarId = getAnimalAvatar(avatarId).id;
  elements.profileAvatarPicker.querySelectorAll(".avatar-choice").forEach((button) => {
    const isSelected = button.dataset.avatarId === selectedAvatarId;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
  setAnimalAvatar(elements.profileModalInitial, selectedAvatarId);
}

function initializeAvatarPicker() {
  const choices = AVATAR_OPTIONS.map((avatar) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "avatar-choice";
    button.dataset.avatarId = avatar.id;
    button.setAttribute("aria-label", `Selecionar avatar ${avatar.name}`);
    button.setAttribute("aria-pressed", "false");
    button.append(createAnimalAvatar(avatar.id));

    const label = document.createElement("span");
    label.textContent = avatar.name;
    button.append(label);
    button.addEventListener("click", () => selectProfileAvatar(avatar.id));
    return button;
  });
  elements.profileAvatarPicker.replaceChildren(...choices);
}

function updatePresenceDot(dot, userId) {
  dot.dataset.userId = userId;
  const isOnline = onlineUserIds.has(userId);
  dot.classList.toggle("is-online", isOnline);
  dot.classList.toggle("is-offline", !isOnline);
}

function updatePresenceStatus(statusElement, userId) {
  statusElement.dataset.userId = userId;
  const isOnline = onlineUserIds.has(userId);
  statusElement.classList.toggle("is-online", isOnline);
  statusElement.classList.toggle("is-offline", !isOnline);
  statusElement.setAttribute("aria-label", isOnline ? "Online" : "Offline");
  const label = statusElement.querySelector(".presence-label");
  if (label) {
    label.textContent = isOnline ? "Online" : "Offline";
  }
  const dot = statusElement.querySelector(".presence-dot");
  if (dot) {
    updatePresenceDot(dot, userId);
  }
}

function refreshPresenceIndicators() {
  document.querySelectorAll(".presence-status[data-user-id]").forEach((statusElement) => {
    updatePresenceStatus(statusElement, statusElement.dataset.userId);
  });
  document.querySelectorAll(".presence-dot[data-user-id]").forEach((dot) => {
    updatePresenceDot(dot, dot.dataset.userId);
  });
}

function createPresenceStatus(userId) {
  const status = document.createElement("span");
  status.className = "presence-status";

  const dot = document.createElement("span");
  dot.className = "presence-dot";
  dot.setAttribute("aria-hidden", "true");

  const label = document.createElement("span");
  label.className = "presence-label";
  status.append(dot, label);
  updatePresenceStatus(status, userId);
  return status;
}

function normalizePublicId(value) {
  const publicId = String(value).trim().toUpperCase();
  if (!PUBLIC_ID_PATTERN.test(publicId)) {
    throw new Error("Informe um ID público no formato KM-ABC234.");
  }
  return publicId;
}

function initials(name) {
  const firstCharacter = Array.from(name.trim())[0];
  return firstCharacter ? firstCharacter.toLocaleUpperCase("pt-BR") : "?";
}

function formatTime(timestamp) {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function cryptoApi() {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error("Este navegador não oferece Web Crypto. Abra o app em uma conexão segura (HTTPS) e atualize o WebView.");
  }
  return window.crypto;
}

function publicJwkFromPrivate(privateJwk) {
  if (
    !privateJwk
    || privateJwk.kty !== "EC"
    || privateJwk.crv !== "P-256"
    || typeof privateJwk.x !== "string"
    || typeof privateJwk.y !== "string"
    || typeof privateJwk.d !== "string"
  ) {
    throw new Error("A chave privada armazenada não é uma chave ECDH P-256 válida.");
  }
  return {
    kty: "EC",
    crv: "P-256",
    x: privateJwk.x,
    y: privateJwk.y,
    ext: true,
    key_ops: [],
  };
}

function parsePublicJwk(value) {
  let jwk;
  try {
    jwk = typeof value === "string" ? JSON.parse(value) : value;
  } catch {
    throw new Error("A chave pública do contato está inválida.");
  }
  if (
    !jwk
    || jwk.kty !== "EC"
    || jwk.crv !== "P-256"
    || typeof jwk.x !== "string"
    || typeof jwk.y !== "string"
  ) {
    throw new Error("A chave pública do contato está ausente ou não é ECDH P-256.");
  }
  return {
    kty: "EC",
    crv: "P-256",
    x: jwk.x,
    y: jwk.y,
    ext: true,
    key_ops: [],
  };
}

async function importPrivateJwk(privateJwk) {
  const crypto = cryptoApi();
  const publicJwk = publicJwkFromPrivate(privateJwk);
  const [privateKey, publicKey] = await Promise.all([
    crypto.subtle.importKey(
      "jwk",
      privateJwk,
      { name: "ECDH", namedCurve: "P-256" },
      false,
      ["deriveKey"],
    ),
    crypto.subtle.importKey(
      "jwk",
      publicJwk,
      { name: "ECDH", namedCurve: "P-256" },
      false,
      [],
    ),
  ]);
  return { privateKey, publicKey, privateJwk, publicJwk };
}

async function fingerprintForPublicJwk(publicJwk) {
  const crypto = cryptoApi();
  const canonicalKey = `${publicJwk.kty}.${publicJwk.crv}.${publicJwk.x}.${publicJwk.y}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonicalKey));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()
    .match(/.{1,8}/g)
    .join(" ");
}

function keyStorageKey() {
  return `${KEY_STORAGE_PREFIX}${currentUser.id}`;
}

async function publishPublicKey(publicJwk) {
  const publicKeyText = JSON.stringify(publicJwk);
  const { error } = await supabaseClient
    .from("profiles")
    .update({ public_key: publicKeyText })
    .eq("id", currentUser.id);
  if (error) {
    throw error;
  }
  currentProfile.public_key = publicKeyText;
}

async function initializeKeyPair() {
  const crypto = cryptoApi();
  const storedJwk = localStorage.getItem(keyStorageKey());
  let privateJwk;

  if (storedJwk) {
    try {
      privateJwk = JSON.parse(storedJwk);
    } catch {
      throw new Error("A chave privada local está inválida; este dispositivo não poderá descriptografar mensagens antigas.");
    }
  } else {
    const generated = await crypto.subtle.generateKey(
      { name: "ECDH", namedCurve: "P-256" },
      true,
      ["deriveKey"],
    );
    privateJwk = await crypto.subtle.exportKey("jwk", generated.privateKey);
    localStorage.setItem(keyStorageKey(), JSON.stringify(privateJwk));
    if (currentProfile.public_key) {
      keyRecoveryWarning = "Uma nova chave foi criada neste dispositivo; mensagens antigas vinculadas à chave anterior não poderão ser descriptografadas aqui.";
    }
  }

  const keyPair = await importPrivateJwk(privateJwk);
  await publishPublicKey(keyPair.publicJwk);
  currentKeyPair = keyPair;
}

function refreshSidebarNotice(message = "", isError = false) {
  const notices = [message, presenceNotice, keyRecoveryWarning].filter(Boolean);
  setNotice(
    elements.sidebarNotice,
    notices.join(" "),
    isError || Boolean(presenceNotice) || keyRecoveryWarningIsError,
  );
}

function updateOnlineUserIds(channel) {
  if (presenceChannel !== channel) {
    return;
  }
  onlineUserIds = new Set(Object.keys(channel.presenceState()));
  refreshPresenceIndicators();
}

function startPresence() {
  if (!supabaseClient || !currentUser || presenceChannel) {
    return;
  }

  const channel = supabaseClient.channel("kryptamsg-presence", {
    config: { presence: { key: currentUser.id } },
  });
  presenceChannel = channel;
  const refresh = () => updateOnlineUserIds(channel);

  channel
    .on("presence", { event: "sync" }, refresh)
    .on("presence", { event: "join" }, refresh)
    .on("presence", { event: "leave" }, refresh)
    .subscribe(async (status) => {
      if (presenceChannel !== channel) {
        return;
      }
      if (status === "SUBSCRIBED") {
        try {
          const trackStatus = await channel.track({
            user_id: currentUser.id,
            online_at: new Date().toISOString(),
          });
          if (presenceChannel !== channel) {
            return;
          }
          if (trackStatus !== "ok") {
            presenceNotice = `Não foi possível publicar presença (${trackStatus}).`;
            refreshSidebarNotice();
            return;
          }
          presenceNotice = "";
          refresh();
        } catch (error) {
          presenceNotice = error.message || "Não foi possível publicar sua presença.";
          refreshSidebarNotice();
        }
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        onlineUserIds.clear();
        refreshPresenceIndicators();
        presenceNotice = "Falha ao conectar ao canal de presença; todos aparecem offline.";
        refreshSidebarNotice();
      }
    });
}

async function stopPresence() {
  const channel = presenceChannel;
  if (!channel) {
    return "";
  }
  presenceChannel = null;
  let failure = "";

  try {
    const status = await channel.untrack();
    if (status !== "ok") {
      failure = `A presença não foi encerrada corretamente (${status}).`;
    }
  } catch (error) {
    failure = error.message || "Não foi possível encerrar a presença.";
  }

  try {
    const status = await supabaseClient.removeChannel(channel);
    if (status !== "ok" && !failure) {
      failure = `O canal de presença não foi removido corretamente (${status}).`;
    }
  } catch (error) {
    failure = failure || error.message || "Não foi possível remover o canal de presença.";
  }

  if (currentUser) {
    onlineUserIds.delete(currentUser.id);
  }
  refreshPresenceIndicators();
  presenceNotice = failure;
  return failure;
}

async function deriveConversationKey(contactPublicKey) {
  if (!currentKeyPair) {
    throw new Error("Sua chave privada não está disponível neste dispositivo.");
  }
  const crypto = cryptoApi();
  const publicJwk = parsePublicJwk(contactPublicKey);
  const publicKey = await crypto.subtle.importKey(
    "jwk",
    publicJwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );
  return crypto.subtle.deriveKey(
    { name: "ECDH", public: publicKey },
    currentKeyPair.privateKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

function bytesToBase64(bytes) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function base64ToBytes(encoded) {
  const binary = atob(encoded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function encryptMessage(plaintext, encryptionKey, conversationId) {
  const crypto = cryptoApi();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: new TextEncoder().encode(conversationId),
    },
    encryptionKey,
    new TextEncoder().encode(plaintext),
  );
  return {
    body: bytesToBase64(new Uint8Array(ciphertext)),
    iv: bytesToBase64(iv),
  };
}

async function decryptMessage(message, encryptionKey, conversationId) {
  const crypto = cryptoApi();
  const plaintext = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: base64ToBytes(message.iv),
      additionalData: new TextEncoder().encode(conversationId),
    },
    encryptionKey,
    base64ToBytes(message.body),
  );
  return new TextDecoder().decode(plaintext);
}

function showAuthenticatedApp() {
  elements.authScreen.classList.add("is-hidden");
  elements.appScreen.classList.remove("is-hidden");
}

function showAuthentication() {
  elements.appScreen.classList.add("is-hidden");
  elements.authScreen.classList.remove("is-hidden");
  closeProfile();
  document.querySelector(".app-shell").classList.remove("chat-open");
  elements.activeChat.classList.add("is-hidden");
  elements.emptyChat.classList.remove("is-hidden");
}

function setAuthMode(mode) {
  authMode = mode;
  authStage = "email";
  pendingOtpEmail = "";
  pendingOtpName = "";
  const isSignup = mode === "signup";
  elements.authResend.classList.add("is-hidden");
  elements.authChangeEmail.classList.add("is-hidden");
  elements.codeField.classList.add("is-hidden");
  elements.authCode.required = false;
  elements.authCode.value = "";
  elements.authEmail.readOnly = false;
  elements.authName.readOnly = false;
  elements.nameField.classList.toggle("is-hidden", !isSignup);
  elements.authName.required = isSignup;
  elements.authSubmit.textContent = "Enviar código";
  elements.loginTab.classList.toggle("is-active", !isSignup);
  elements.signupTab.classList.toggle("is-active", isSignup);
  elements.loginTab.setAttribute("aria-selected", String(!isSignup));
  elements.signupTab.setAttribute("aria-selected", String(isSignup));
  setNotice(elements.authNotice, "");
}

function setAuthBusy(isBusy) {
  [
    elements.authSubmit,
    elements.authResend,
    elements.authChangeEmail,
    elements.loginTab,
    elements.signupTab,
  ].forEach((button) => { button.disabled = isBusy; });
}

function setProfilePresentation(profile) {
  setAnimalAvatar(elements.profileInitial, profile.avatar_id);
  selectProfileAvatar(profile.avatar_id);
  elements.profileDisplayName.textContent = profile.name;
  elements.profilePublicId.textContent = profile.public_id;
  elements.profileName.value = profile.name;
  elements.syncContacts.checked = profile.sync_contacts_enabled;
  elements.profilePresence.dataset.userId = currentUser.id;
  elements.profileHeaderPresenceDot.dataset.userId = currentUser.id;
  elements.profileModalPresenceDot.dataset.userId = currentUser.id;
  refreshPresenceIndicators();
}

async function loadProfile() {
  const owner = currentUser.id;
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id, name, public_id, public_key, avatar_id, active_session_id, sync_contacts_enabled")
    .eq("id", currentUser.id)
    .single();

  if (error) {
    throw error;
  }
  if (!currentUser || currentUser.id !== owner) return;
  currentProfile = data;
  setProfilePresentation(data);
}

function sessionStorageKey(userId) {
  return `${SESSION_STORAGE_PREFIX}${userId}`;
}

async function closeSessionChannel() {
  if (!sessionChannel) return;
  const channel = sessionChannel;
  sessionChannel = null;
  const status = await supabaseClient.removeChannel(channel);
  if (status !== "ok") throw new Error(`Não foi possível encerrar o canal de sessão (${status}).`);
}

function startSessionChannel() {
  if (!currentUser || sessionChannel) return;
  const owner = currentUser.id;
  const channel = supabaseClient.channel(`kryptamsg-session-${owner}`)
    .on("postgres_changes", {
      event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${owner}`,
    }, () => {
      void checkActiveSession().catch((error) => {
        setNotice(elements.sidebarNotice, error.message || "Não foi possível verificar a sessão.", true);
      });
    })
    .subscribe((status) => {
      if (sessionChannel !== channel) return;
      if (status === "SUBSCRIBED") {
        void checkActiveSession().catch((error) => {
          setNotice(elements.sidebarNotice, error.message || "Não foi possível verificar a sessão.", true);
        });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        setNotice(elements.sidebarNotice, "Falha na conexão de monitoramento da sessão.", true);
      }
    });
  sessionChannel = channel;
}

async function claimActiveSession() {
  const owner = currentUser.id;
  const sessionId = crypto.randomUUID();
  let stored = false;
  try {
    localStorage.setItem(sessionStorageKey(owner), sessionId);
    stored = true;
    activeSessionId = sessionId;
    const { error } = await supabaseClient.from("profiles")
      .update({ active_session_id: sessionId, session_updated_at: new Date().toISOString() })
      .eq("id", owner).select("id").single();
    if (error) throw error;
    startSessionChannel();
    if (!await checkActiveSession()) throw new Error("Sua conta foi conectada em outro dispositivo.");
  } catch (error) {
    const failures = [error.message || "Não foi possível registrar a sessão."];
    if (stored) {
      try {
        if (localStorage.getItem(sessionStorageKey(owner)) === sessionId) {
          localStorage.removeItem(sessionStorageKey(owner));
        }
      } catch (storageError) {
        failures.push(storageError.message || "Falha ao limpar a sessão local.");
      }
    }
    if (currentUser && currentUser.id === owner && (activeSessionId === sessionId || !activeSessionId)) {
      activeSessionId = null;
      currentUser = null;
      try {
        await closeSessionChannel();
      } catch (channelError) {
        failures.push(channelError.message || "Falha ao encerrar o canal de sessão.");
      }
      try {
        const signOut = await supabaseClient.auth.signOut({ scope: "local" });
        if (signOut.error) failures.push(signOut.error.message);
      } catch (signOutError) {
        failures.push(signOutError.message || "Falha ao encerrar a sessão.");
      }
    }
    throw new Error(failures.join(" "));
  }
}

async function checkActiveSession() {
  if (!currentUser || !activeSessionId) return false;
  const owner = currentUser.id;
  const sessionId = activeSessionId;
  if (sessionCheckInProgress && sessionCheckInProgress.owner === owner
    && sessionCheckInProgress.sessionId === sessionId) return sessionCheckInProgress.promise;
  const check = { owner, sessionId, promise: null };
  check.promise = (async () => {
    const { data, error } = await supabaseClient.from("profiles")
      .select("active_session_id").eq("id", owner).single();
    if (error) throw error;
    if (!currentUser || currentUser.id !== owner || activeSessionId !== sessionId) return false;
    const stored = localStorage.getItem(sessionStorageKey(owner));
    if (stored && stored !== activeSessionId && stored === data.active_session_id) {
      activeSessionId = stored;
    }
    if (data.active_session_id !== activeSessionId || !stored) {
      await terminateSupersededSession();
      return false;
    }
    return true;
  })();
  sessionCheckInProgress = check;
  try {
    return await check.promise;
  } finally {
    if (sessionCheckInProgress === check) sessionCheckInProgress = null;
  }
}

async function enterAuthenticatedApp() {
  const owner = currentUser.id;
  const isCurrent = () => currentUser && currentUser.id === owner && activeSessionId;
  await loadProfile();
  if (!isCurrent()) return;
  await openLocalDatabase();
  if (!isCurrent()) return;
  showAuthenticatedApp();
  let contactsError = "";
  if (currentProfile.sync_contacts_enabled) {
    try {
      await restoreSavedContacts();
      await syncExistingContacts();
    } catch (error) {
      contactsError = error.message || "Não foi possível sincronizar os contatos.";
      contactsSyncPending = true;
    }
    if (!isCurrent()) return;
  }
  keyRecoveryWarning = "";
  keyRecoveryWarningIsError = false;
  presenceNotice = "";
  try {
    await initializeKeyPair();
  } catch (error) {
    keyRecoveryWarning = error.message || "Não foi possível inicializar a criptografia neste dispositivo.";
    keyRecoveryWarningIsError = true;
  }
  if (!isCurrent()) return;
  startPresence();
  startMessageEvents();
  await syncMailbox();
  if (!isCurrent()) return;
  await loadConversations();
  if (!isCurrent()) return;
  refreshSidebarNotice(contactsError, Boolean(contactsError));
}

function makeConversationItem(conversation, contact, unreadCount) {
  const item = document.createElement("div");
  item.className = "conversation-item";
  item.dataset.conversationId = conversation.id;
  if (conversation.id === activeConversationId) {
    item.classList.add("is-selected");
  }

  const openButton = document.createElement("button");
  openButton.type = "button";
  openButton.className = "conversation-open";
  openButton.setAttribute("aria-label", `Abrir conversa com ${contact.name}`);

  const avatarWrap = document.createElement("span");
  avatarWrap.className = "avatar-presence";

  const avatar = document.createElement("span");
  avatar.className = "avatar";
  setAnimalAvatar(avatar, contact.avatar_id);

  const avatarDot = document.createElement("span");
  avatarDot.className = "presence-dot";
  avatarDot.setAttribute("aria-hidden", "true");
  updatePresenceDot(avatarDot, contact.id);
  avatarWrap.append(avatar, avatarDot);

  const details = document.createElement("span");
  details.className = "conversation-details";

  const heading = document.createElement("span");
  heading.className = "conversation-heading";

  const name = document.createElement("span");
  name.className = "conversation-name";
  name.textContent = contact.name;

  const publicId = document.createElement("span");
  publicId.className = "conversation-public-id";
  publicId.textContent = contact.public_id;

  heading.append(name, createPresenceStatus(contact.id));
  details.append(heading, publicId);
  openButton.append(avatarWrap, details);
  if (unreadCount) {
    const unreadBadge = document.createElement("span");
    unreadBadge.className = "conversation-unread";
    unreadBadge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
    unreadBadge.setAttribute("aria-label", `${unreadCount} mensagens não lidas`);
    openButton.append(unreadBadge);
  }
  openButton.addEventListener("click", () => {
    void openConversation(conversation, contact);
  });

  const actions = document.createElement("details");
  actions.className = "conversation-actions";
  const summary = document.createElement("summary");
  summary.setAttribute("aria-label", `Ações da conversa com ${contact.name}`);
  summary.textContent = "⋮";
  const menu = document.createElement("div");
  menu.className = "conversation-actions-menu";
  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "conversation-delete-action";
  deleteButton.textContent = "Apagar conversa";
  deleteButton.addEventListener("click", () => {
    actions.open = false;
    void deleteConversation(conversation, contact);
  });
  menu.append(deleteButton);
  actions.append(summary, menu);
  item.append(openButton, actions);
  return item;
}

async function getConversationContact(conversationId) {
  const { data, error } = await supabaseClient.rpc("get_conversation_contact", {
    conversation_uuid: conversationId,
  });
  if (error) {
    throw error;
  }
  if (!data || data.length === 0) {
    throw new Error("Não foi possível carregar o contato desta conversa.");
  }
  return data[0];
}

function updateChatControls() {
  const unavailable = !activeEncryptionKey || !activeBlockStatus
    || activeBlockStatus.blocked_by_me || activeBlockStatus.blocked_by_contact;
  elements.messageInput.disabled = unavailable;
  elements.messageSubmit.disabled = unavailable;
  elements.emojiToggle.disabled = unavailable;
  elements.audioRecord.disabled = unavailable;
}

async function getBlockStatus(conversationId) {
  const { data, error } = await supabaseClient.rpc("get_conversation_block_status", {
    conversation_uuid: conversationId,
  });
  if (error) throw error;
  if (!data || data.length !== 1) throw new Error("Não foi possível verificar o bloqueio desta conversa.");
  return data[0];
}

async function refreshBlockStatus(conversationId) {
  const status = await getBlockStatus(conversationId);
  if (conversationId !== activeConversationId) return status;
  activeBlockStatus = status;
  elements.chatBlockToggle.disabled = false;
  elements.chatBlockToggle.textContent = status.blocked_by_me ? "Desbloquear" : "Bloquear";
  const blocked = status.blocked_by_me || status.blocked_by_contact;
  elements.chatBlockNotice.textContent = blocked ? "Envio indisponível: esta conversa está bloqueada." : "";
  elements.chatBlockNotice.classList.toggle("is-hidden", !blocked);
  if (blocked && audioRecorder) stopAudioRecording();
  updateChatControls();
  return status;
}

async function loadBlockedContacts() {
  const owner = currentUser.id;
  const { data, error } = await supabaseClient.rpc("list_blocked_contacts");
  if (error) throw error;
  if (!currentUser || currentUser.id !== owner) return;
  if (!data.length) {
    const empty = document.createElement("p");
    empty.className = "blocked-contact";
    empty.textContent = "Nenhum contato bloqueado.";
    elements.blockedList.replaceChildren(empty);
    return;
  }
  elements.blockedList.replaceChildren(...data.map((contact) => {
    const row = document.createElement("div");
    row.className = "blocked-contact";
    const label = document.createElement("span");
    label.textContent = `${contact.name} · ${contact.public_id}`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "blocked-unblock";
    button.textContent = "Desbloquear";
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        await setContactBlocked(contact.id, false);
        await loadBlockedContacts();
      } catch (error) {
        setNotice(elements.profileNotice, error.message || "Não foi possível desbloquear o contato.", true);
        button.disabled = false;
      }
    });
    row.append(label, button);
    return row;
  }));
}

async function setContactBlocked(contactId, blocked) {
  const owner = currentUser.id;
  const query = supabaseClient.from("blocked_users");
  const result = blocked
    ? await query.insert({ blocker_id: owner, blocked_id: contactId })
    : await query.delete().eq("blocker_id", owner).eq("blocked_id", contactId);
  if (result.error && !(blocked && result.error.code === "23505")) throw result.error;
  if (currentUser && currentUser.id === owner && activeContact && activeContact.id === contactId) {
    await refreshBlockStatus(activeConversationId);
  }
  if (!blocked && currentUser && currentUser.id === owner) {
    void syncMailbox().catch(() => {});
  }
}

async function toggleContactBlock() {
  if (!activeContact || !activeBlockStatus) return;
  const contactId = activeContact.id;
  const blocked = !activeBlockStatus.blocked_by_me;
  elements.chatBlockToggle.disabled = true;
  try {
    await setContactBlocked(contactId, blocked);
  } catch (error) {
    setNotice(elements.sidebarNotice, error.message || "Não foi possível alterar o bloqueio.", true);
    if (activeContact && activeContact.id === contactId) elements.chatBlockToggle.disabled = false;
  }
}

async function fetchConversations() {
  const conversations = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabaseClient
      .from("conversations")
      .select("id, user1_id, user2_id, created_at, last_message_at")
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + 499);
    if (error) throw error;
    conversations.push(...data);
    if (data.length < 500) break;
  }
  return conversations;
}

async function loadConversations() {
  setNotice(elements.sidebarNotice, "");
  try {
    const conversations = await fetchConversations();
    const localStats = new Map();
    for (const message of await localOwnerMessages()) {
      const stats = localStats.get(message.conversation_id) || { unread: 0, lastMessageAt: 0 };
      stats.lastMessageAt = Math.max(stats.lastMessageAt, Date.parse(message.created_at) || 0);
      if (message.sender_id !== currentUser.id && !message.read_at && !message.seen_locally) {
        stats.unread += 1;
      }
      localStats.set(message.conversation_id, stats);
    }
    const items = (await Promise.all(
      conversations.map(async (conversation) => ({
        conversation,
        contact: await getConversationContact(conversation.id),
        local: await localGet("conversations", conversation.id),
      })),
    )).filter((item) => !item.local || !item.local.hidden);
    items.sort((a, b) => {
      const timestamp = (item) => Math.max(
        Date.parse(item.conversation.last_message_at) || 0,
        localStats.get(item.conversation.id)?.lastMessageAt || 0,
        Date.parse(item.conversation.created_at) || 0,
      );
      return timestamp(b) - timestamp(a) || a.conversation.id.localeCompare(b.conversation.id);
    });
    elements.conversationList.replaceChildren(
      ...items.map(({ conversation, contact }) => makeConversationItem(
        conversation, contact, localStats.get(conversation.id)?.unread || 0,
      )),
    );
    elements.conversationCount.textContent = String(items.length);
    refreshSidebarNotice();
  } catch (error) {
    setNotice(elements.sidebarNotice, error.message || "Erro ao carregar conversas.", true);
  }
}

async function saveContacts(contacts) {
  if (!currentProfile || !currentProfile.sync_contacts_enabled || contacts.length === 0) return;
  const rows = contacts.map((contact) => ({
    owner_id: currentUser.id, contact_id: contact.id, contact_public_id: contact.public_id,
  }));
  for (let offset = 0; offset < rows.length; offset += 500) {
    const { error } = await supabaseClient.from("saved_contacts")
      .upsert(rows.slice(offset, offset + 500), { onConflict: "owner_id,contact_id" });
    if (error) throw error;
  }
}

async function syncExistingContacts() {
  const conversations = await fetchConversations();
  const contacts = await Promise.all(conversations.map(async (conversation) => {
    const local = await localGet("conversations", conversation.id);
    return local && local.hidden ? null : getConversationContact(conversation.id);
  }));
  await saveContacts(contacts.filter(Boolean));
}

async function restoreSavedContacts() {
  const contacts = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabaseClient.from("saved_contacts")
      .select("contact_id").order("contact_id").range(offset, offset + 499);
    if (error) throw error;
    contacts.push(...data);
    if (data.length < 500) break;
  }
  const existing = new Set((await fetchConversations()).map((conversation) =>
    conversation.user1_id === currentUser.id ? conversation.user2_id : conversation.user1_id));
  const rows = contacts.filter((contact) => !existing.has(contact.contact_id)).map((contact) => {
    const [user1_id, user2_id] = [currentUser.id, contact.contact_id].sort();
    return { user1_id, user2_id };
  });
  for (let offset = 0; offset < rows.length; offset += 500) {
    const { error } = await supabaseClient.from("conversations")
      .upsert(rows.slice(offset, offset + 500), { onConflict: "user1_id,user2_id", ignoreDuplicates: true });
    if (error) throw error;
  }
}

function messageDeliveryInfo(message) {
  if (message.pending) {
    return { state: "pending", label: "Pendente de confirmação do servidor" };
  }
  if (message.read_at) {
    return { state: "read", label: "Visualizada pelo destinatário" };
  }
  if (message.delivered_at) {
    return { state: "delivered", label: "Entregue ao destinatário" };
  }
  return { state: "sent", label: "Aguardando entrega ao destinatário" };
}

function createMessageActions(message) {
  const actions = document.createElement("details");
  actions.className = "message-actions";

  const summary = document.createElement("summary");
  summary.setAttribute("aria-label", "Ações da mensagem");
  summary.textContent = "⋮";

  const menu = document.createElement("div");
  menu.className = "message-actions-menu";
  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.textContent = "Copiar texto";
  copyButton.addEventListener("click", () => {
    actions.open = false;
    void copyMessageText(message.id);
  });

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "message-delete-action";
  deleteButton.textContent = "Apagar mensagem";
  deleteButton.addEventListener("click", () => {
    actions.open = false;
    void deleteMessage(message.id);
  });

  if (message.msg_type !== "audio") menu.append(copyButton);
  menu.append(deleteButton);
  actions.append(summary, menu);
  return actions;
}

function clearAudioPlayers() {
  elements.messageList.querySelectorAll("audio").forEach((audio) => audio.pause());
  for (const url of audioObjectUrls) URL.revokeObjectURL(url);
  audioObjectUrls = [];
}

function renderMessages() {
  clearAudioPlayers();
  const messages = Array.from(messageById.values()).sort(
    (first, second) => new Date(first.created_at) - new Date(second.created_at),
  );
  const nodes = messages.map((message) => {
    const row = document.createElement("div");
    row.className = "message-row";
    if (message.sender_id === currentUser.id) {
      row.classList.add("is-mine");
    }

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    let body;
    if (message.msg_type === "audio" && message.audioBlob) {
      body = document.createElement("div");
      body.className = "voice-player";
      const audio = document.createElement("audio");
      const url = URL.createObjectURL(message.audioBlob);
      audioObjectUrls.push(url);
      audio.src = url;
      const play = document.createElement("button");
      play.type = "button";
      play.textContent = "▶";
      play.setAttribute("aria-label", "Reproduzir áudio");
      const progress = document.createElement("input");
      progress.type = "range";
      progress.min = "0";
      progress.max = String(message.audio_duration_sec);
      progress.step = "0.1";
      progress.value = "0";
      progress.setAttribute("aria-label", "Progresso do áudio");
      const duration = document.createElement("span");
      duration.textContent = formatAudioTime(message.audio_duration_sec);
      play.addEventListener("click", () => {
        if (audio.paused) {
          audio.play().catch((error) => setNotice(elements.sidebarNotice, error.message || "Não foi possível reproduzir o áudio.", true));
        } else audio.pause();
      });
      audio.addEventListener("play", () => { play.textContent = "❚❚"; play.setAttribute("aria-label", "Pausar áudio"); });
      audio.addEventListener("pause", () => { play.textContent = "▶"; play.setAttribute("aria-label", "Reproduzir áudio"); });
      audio.addEventListener("timeupdate", () => { progress.value = String(audio.currentTime); });
      audio.addEventListener("error", () => setNotice(elements.sidebarNotice, "Este dispositivo não conseguiu reproduzir o áudio.", true));
      progress.addEventListener("input", () => { audio.currentTime = Number(progress.value); });
      body.append(audio, play, progress, duration);
    } else {
      body = document.createElement("p");
      body.className = "message-body";
      body.textContent = message.msg_type === "audio" ? "[Áudio indisponível neste dispositivo]" : message.plaintext;
    }

    const time = document.createElement("time");
    time.className = "message-time";
    time.dateTime = message.created_at;
    time.textContent = formatTime(message.created_at);

    const footer = document.createElement("div");
    footer.className = "message-meta";
    footer.append(time);
    if (message.sender_id === currentUser.id) {
      const status = messageDeliveryInfo(message);
      const indicator = document.createElement("span");
      indicator.className = "message-delivery-status";
      indicator.dataset.status = status.state;
      indicator.setAttribute("aria-label", status.label);
      indicator.title = status.label;
      for (let index = 0; index < 3; index += 1) {
        const dot = document.createElement("span");
        dot.className = "message-delivery-dot";
        indicator.append(dot);
      }
      footer.append(indicator);
    }
    footer.append(createMessageActions(message));

    bubble.append(body, footer);
    row.append(bubble);
    return row;
  });
  elements.messageList.replaceChildren(...nodes);
  elements.messageList.scrollTop = elements.messageList.scrollHeight;
}

async function copyMessageText(messageId) {
  const message = messageById.get(messageId);
  if (!message) {
    return;
  }
  try {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
      throw new Error("A cópia não está disponível neste navegador.");
    }
    await navigator.clipboard.writeText(message.plaintext);
    showToast("Texto copiado.");
  } catch (error) {
    setNotice(elements.sidebarNotice, error.message || "Não foi possível copiar a mensagem.", true);
  }
}

async function deleteMessage(messageId) {
  const message = messageById.get(messageId);
  if (!message) {
    return;
  }
  if (message.pending) {
    setNotice(elements.sidebarNotice, "Aguarde a sincronização da mensagem antes de apagá-la para ambos.", true);
    return;
  }
  try {
    const local = await localGet("messages", messageId);
    if (!local) throw new Error("Mensagem não encontrada neste dispositivo.");
    local.deleting = true;
    await updateLocalMessage(local);
    await finishMessageDeletion(local);
  } catch (error) {
    setNotice(elements.sidebarNotice, error.message || "Não foi possível apagar a mensagem.", true);
  }
}

async function finishMessageDeletion(message) {
  const { error } = await supabaseClient.rpc("send_message_event", {
    conversation_uuid: message.conversation_id, message_uuid: message.id, event_kind: "delete",
  });
  if (error) throw error;
  if (message.msg_type === "audio") {
    const path = `${message.conversation_id}/${message.id}`;
    const removal = await supabaseClient.storage.from("voice-messages").remove([path]);
    if (removal.error) throw removal.error;
    await removeAudio(message.id);
  }
  await removeLocalMessage(message.id);
  messageById.delete(message.id);
  messageStatusById.delete(message.id);
  renderMessages();
}

async function addEncryptedMessage(message, encryptionKey, conversationId) {
  if (
    !message
    || message.conversation_id !== activeConversationId
    || !message.id
  ) {
    return;
  }
  let plaintext = MESSAGE_UNAVAILABLE;
  if (message.msg_type === "audio") {
    const cached = await getAudio(message.id);
    if (conversationId !== activeConversationId) return;
    messageById.set(message.id, { ...message, audioBlob: cached && cached.blob });
    renderMessages();
    return;
  }
  if (message.iv && encryptionKey) {
    try {
      plaintext = await decryptMessage(message, encryptionKey, conversationId);
    } catch {
      plaintext = MESSAGE_UNAVAILABLE;
    }
  }
  if (conversationId !== activeConversationId) {
    return;
  }
  const status = messageStatusById.get(message.id);
  messageById.set(message.id, { ...message, ...status, plaintext });
  renderMessages();
}

async function closeRealtimeChannel() {
  if (realtimeChannel) {
    await supabaseClient.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
}

function isActiveConversationVisible(conversationId) {
  return conversationId === activeConversationId
    && document.visibilityState === "visible"
    && !elements.appScreen.classList.contains("is-hidden")
    && !elements.activeChat.classList.contains("is-hidden")
    && document.querySelector(".app-shell").classList.contains("chat-open");
}

async function markMessagesRead(conversationId) {
  try {
    const messages = await localMessages(conversationId);
    for (const message of messages) {
      if (message.sender_id === currentUser.id || message.read_at || message.seen_locally) continue;
      message.seen_locally = true;
      await updateLocalMessage(message);
    }
    await loadConversations();
    for (const message of messages) {
      if (message.sender_id === currentUser.id || message.read_at) continue;
      await confirmMessageRead(message);
    }
  } catch (error) {
    setNotice(elements.sidebarNotice, error.message || "Não foi possível confirmar a leitura.", true);
  }
}

async function confirmMessageRead(message) {
  const { error } = await supabaseClient.rpc("send_message_event", {
    conversation_uuid: message.conversation_id, message_uuid: message.id, event_kind: "read",
  });
  if (error) throw error;
  message.read_at = new Date().toISOString();
  await updateLocalMessage(message);
}

function notifyIncomingMessage() {
  if (document.visibilityState === "visible") {
    showToast("Nova mensagem em outra conversa.");
    return;
  }

  pendingNotificationCount += 1;
  if (typeof window.Notification !== "function" || window.Notification.permission !== "granted") {
    return;
  }
  try {
    const notification = new window.Notification("KryptaMsg", {
      body: "Você recebeu uma mensagem criptografada.",
      icon: "kryptamsg-logo.png",
      tag: "kryptamsg-nova-mensagem",
    });
    notification.addEventListener("click", () => window.focus(), { once: true });
  } catch (error) {
    console.warn("A notificação local não pôde ser exibida.", error);
  }
}

async function handleConversationDeleted(conversationId) {
  const wasActive = activeConversationId === conversationId;
  if (wasActive) {
    conversationOpenSequence += 1;
    await closeRealtimeChannel();
    if (activeConversationId === conversationId) {
      activeConversationId = null;
      activeConversation = null;
      activeContact = null;
      activeEncryptionKey = null;
      activeBlockStatus = null;
      messageById = new Map();
      messageStatusById = new Map();
      clearAudioPlayers();
      elements.messageList.replaceChildren();
      elements.activeChat.classList.add("is-hidden");
      elements.emptyChat.classList.remove("is-hidden");
      document.querySelector(".app-shell").classList.remove("chat-open");
    }
  }
  await loadConversations();
  showToast("A conversa foi apagada deste dispositivo.");
}

async function deleteConversation(conversation, contact) {
  if (!window.confirm(`Apagar a conversa com ${contact.name} apenas deste dispositivo?`)) {
    return;
  }
  try {
    if (syncInProgress) await syncInProgress;
    const messages = await localMessages(conversation.id);
    if (messages.some((message) => message.pending)) {
      setNotice(elements.sidebarNotice, "Aguarde o envio das mensagens pendentes antes de apagar esta conversa.", true);
      return;
    }
    for (const message of messages) {
      if (message.msg_type === "audio") await removeAudio(message.id);
    }
    await hideLocalConversation(conversation.id);
    await handleConversationDeleted(conversation.id);
  } catch (error) {
    setNotice(elements.sidebarNotice, error.message || "Não foi possível apagar a conversa.", true);
  }
}

async function syncMailbox() {
  if (!currentUser || !supabaseClient) return;
  if (syncInProgress) return syncInProgress;
  const owner = currentUser.id;
  syncInProgress = (async () => {
    let messagesChanged = false;
    let blockedPending = false;
    let events;
    do {
      const eventsResult = await supabaseClient.from("message_events")
        .select("id, conversation_id, message_id, kind, created_at").order("created_at").limit(500);
      if (eventsResult.error) throw eventsResult.error;
      events = eventsResult.data;
      for (const event of events) {
        if (!currentUser || currentUser.id !== owner) return;
        const local = await localGet("messages", event.message_id);
        if (event.kind === "delete") {
          if (!local || local.conversation_id === event.conversation_id) {
            if (!local || local.msg_type === "audio") {
              const removal = await supabaseClient.storage.from("voice-messages")
                .remove([`${event.conversation_id}/${event.message_id}`]);
              if (removal.error) throw removal.error;
            }
            await removeLocalMessage(event.message_id);
            await removeAudio(event.message_id);
            messagesChanged = messageById.delete(event.message_id) || messagesChanged;
          }
        } else if (local && local.conversation_id === event.conversation_id && local.sender_id === owner) {
          local.pending = false;
          if (event.kind === "delivered") local.delivered_at = event.created_at;
          if (event.kind === "read") {
            local.delivered_at = local.delivered_at || event.created_at;
            local.read_at = event.created_at;
          }
          await updateLocalMessage(local);
          if (messageById.has(local.id)) {
            messageById.set(local.id, { ...messageById.get(local.id), ...local });
            messagesChanged = true;
          }
        }
        const { error } = await supabaseClient.from("message_events").delete().eq("id", event.id);
        if (error) throw error;
      }
    } while (events.length === 500);

    for (const message of await localOwnerMessages()) {
      if (message.deleting) {
        await finishMessageDeletion(message);
        continue;
      }
      if (message.sender_id !== owner && message.seen_locally && !message.read_at) {
        await confirmMessageRead(message);
      }
      if (!message.pending || message.sender_id !== owner) continue;
      const { error } = await supabaseClient.from("messages").insert({
        id: message.id, conversation_id: message.conversation_id, sender_id: owner,
        body: message.body, iv: message.iv, sender_saved: true,
        ...(message.msg_type === "audio" ? {
          msg_type: "audio", audio_path: message.audio_path, audio_duration_sec: message.audio_duration_sec,
        } : {}),
      });
      if (error && error.code !== "23505") {
        if (error.code === "42501") {
          const status = await getBlockStatus(message.conversation_id);
          if (status.blocked_by_me || status.blocked_by_contact) {
            blockedPending = true;
            if (message.conversation_id === activeConversationId) {
              await refreshBlockStatus(message.conversation_id);
            }
            continue;
          }
        }
        throw error;
      }
      if (message.msg_type === "audio") {
        const cached = await getAudio(message.id);
        if (!cached || !cached.encryptedBlob) throw new Error("Áudio pendente não encontrado neste dispositivo.");
        const upload = await supabaseClient.storage.from("voice-messages")
          .upload(message.audio_path, cached.encryptedBlob, { contentType: "application/octet-stream" });
        if (upload.error && upload.error.statusCode !== "409" && upload.error.status !== 409) throw upload.error;
      }
      const latest = await localGet("messages", message.id);
      if (latest) {
        latest.pending = false;
        await updateLocalMessage(latest);
        if (messageById.has(message.id)) {
          messageById.set(message.id, { ...messageById.get(message.id), pending: false });
          messagesChanged = true;
        }
      }
    }

    let conversationsChanged = false;
    let messages;
    do {
      const result = await supabaseClient.from("messages")
        .select("id, conversation_id, sender_id, body, iv, created_at, delivered_at, read_at, sender_saved, recipient_saved, msg_type, audio_path, audio_duration_sec, audio_downloaded_at")
        .or(`and(sender_id.eq.${owner},sender_saved.eq.false),and(sender_id.neq.${owner},recipient_saved.eq.false)`)
        .order("created_at").limit(500);
      if (result.error) throw result.error;
      messages = result.data;
      for (const message of messages) {
        if (!currentUser || currentUser.id !== owner) return;
        const isIncoming = message.sender_id !== owner;
        if (isIncoming && message.msg_type === "audio") {
          let cached = await getAudio(message.id);
          if (!cached) {
            const contact = await getConversationContact(message.conversation_id);
            const key = await deriveConversationKey(parsePublicJwk(contact.public_key));
            const metadata = JSON.parse(await decryptMessage(message, key, message.conversation_id));
            if (!["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"].includes(metadata.mime)) {
              throw new Error("Formato de áudio não suportado.");
            }
            const download = await supabaseClient.storage.from("voice-messages").download(message.audio_path);
            if (download.error) throw download.error;
            const bytes = await crypto.subtle.decrypt({
              name: "AES-GCM", iv: base64ToBytes(metadata.iv),
              additionalData: new TextEncoder().encode(message.conversation_id),
            }, key, await download.data.arrayBuffer());
            cached = { blob: new Blob([bytes], { type: metadata.mime }) };
            await putAudio(message.id, cached.blob);
          }
          if (message.audio_path) {
            const removal = await supabaseClient.storage.from("voice-messages").remove([message.audio_path]);
            if (removal.error) throw removal.error;
            const completion = await supabaseClient.rpc("complete_audio_download", { message_uuid: message.id });
            if (completion.error) throw completion.error;
            message.audio_downloaded_at = new Date().toISOString();
            message.audio_path = null;
          }
        }
        const inserted = await saveLocalMessage(message, isIncoming);
        if (!inserted && message.msg_type === "audio" && await localGet("ignored", message.id)) {
          await removeAudio(message.id);
        }
        const { error } = await supabaseClient.rpc("acknowledge_message", { message_uuid: message.id });
        if (error) throw error;
        if (inserted && isIncoming) {
          conversationsChanged = true;
          contactsSyncPending = true;
          if (!isActiveConversationVisible(message.conversation_id)) notifyIncomingMessage();
        }
        if (message.conversation_id === activeConversationId && inserted) {
          await addEncryptedMessage(message, activeEncryptionKey, activeConversationId);
        }
      }
    } while (messages.length === 500);
    if (contactsSyncPending && currentProfile && currentProfile.sync_contacts_enabled) {
      await restoreSavedContacts();
      await syncExistingContacts();
      contactsSyncPending = false;
    }
    if (activeConversationId && messagesChanged) renderMessages();
    if (activeConversationId && isActiveConversationVisible(activeConversationId)) {
      await markMessagesRead(activeConversationId);
    } else if (conversationsChanged) {
      await loadConversations();
    }
    if (activeConversationId) {
      const conversationId = activeConversationId;
      try {
        await refreshBlockStatus(conversationId);
      } catch (error) {
        if (conversationId === activeConversationId) {
          activeBlockStatus = null;
          updateChatControls();
        }
        throw error;
      }
    }
    if (blockedPending) {
      setNotice(elements.sidebarNotice, "Há mensagens pendentes em uma conversa bloqueada. Elas não serão enviadas enquanto o bloqueio estiver ativo.", true);
    }
  })();
  try {
    await syncInProgress;
  } catch (error) {
    setNotice(elements.sidebarNotice, error.message || "Falha ao sincronizar mensagens com o dispositivo.", true);
    throw error;
  } finally {
    syncInProgress = null;
  }
}

async function closeMessageEventsChannel() {
  if (!messageEventsChannel) {
    return "";
  }
  const channel = messageEventsChannel;
  messageEventsChannel = null;
  try {
    const status = await supabaseClient.removeChannel(channel);
    if (status !== "ok") {
      return `Não foi possível remover o canal de mensagens (${status}).`;
    }
  } catch (error) {
    return error.message || "Não foi possível remover o canal de mensagens.";
  }
  return "";
}

function startMessageEvents() {
  if (!supabaseClient || !currentUser || messageEventsChannel) {
    return;
  }
  const channel = supabaseClient
    .channel("kryptamsg-message-events")
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages" },
      () => { void syncMailbox().catch(() => {}); },
    )
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "message_events", filter: `recipient_id=eq.${currentUser.id}` },
      () => { void syncMailbox().catch(() => {}); },
    )
    .subscribe((status) => {
      if (messageEventsChannel !== channel) {
        return;
      }
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        elements.realtimeIndicator.classList.add("is-error");
        elements.realtimeIndicator.classList.remove("is-connected");
        elements.realtimeIndicator.setAttribute("aria-label", "Falha na conexão em tempo real");
        setNotice(elements.sidebarNotice, "Falha ao conectar às notificações em tempo real.", true);
      } else if (status === "SUBSCRIBED") {
        elements.realtimeIndicator.classList.add("is-connected");
        elements.realtimeIndicator.classList.remove("is-error");
        elements.realtimeIndicator.setAttribute("aria-label", "Conectado em tempo real");
        void syncMailbox().catch(() => {});
      }
    });
  messageEventsChannel = channel;
}

async function openConversation(conversation, contact) {
  stopAudioRecording();
  setEmojiPickerOpen(false);
  const sequence = ++conversationOpenSequence;
  const conversationId = conversation.id;
  await closeRealtimeChannel();
  if (sequence !== conversationOpenSequence) {
    return;
  }
  activeConversationId = conversationId;
  activeConversation = conversation;
  activeContact = contact;
  activeEncryptionKey = null;
  activeBlockStatus = null;
  messageById = new Map();
  messageStatusById = new Map();
  clearAudioPlayers();
  elements.messageList.replaceChildren();
  elements.messageInput.value = "";
  elements.messageInput.disabled = true;
  elements.messageSubmit.disabled = true;
  elements.emojiToggle.disabled = true;
  elements.audioRecord.disabled = true;
  elements.chatBlockToggle.disabled = true;
  elements.chatBlockToggle.textContent = "Bloquear";
  elements.chatBlockNotice.classList.add("is-hidden");
  updateCharacterCount();
  setAnimalAvatar(elements.chatAvatar, contact.avatar_id);
  elements.chatContactName.textContent = contact.name;
  elements.chatContactPublicId.textContent = contact.public_id;
  elements.chatPresence.dataset.userId = contact.id;
  elements.chatAvatarPresenceDot.dataset.userId = contact.id;
  refreshPresenceIndicators();
  elements.chatKeyFingerprint.textContent = "Chave indisponível";
  elements.emptyChat.classList.add("is-hidden");
  elements.activeChat.classList.remove("is-hidden");
  const connected = messageEventsChannel && messageEventsChannel.state === "joined";
  elements.realtimeIndicator.classList.toggle("is-connected", Boolean(connected));
  elements.realtimeIndicator.classList.remove("is-error");
  elements.realtimeIndicator.setAttribute("aria-label", connected ? "Conectado em tempo real" : "Conectando");
  document.querySelector(".app-shell").classList.add("chat-open");
  let encryptionError = "";
  try {
    const contactPublicJwk = parsePublicJwk(contact.public_key);
    elements.chatKeyFingerprint.textContent = await fingerprintForPublicJwk(contactPublicJwk);
    if (sequence !== conversationOpenSequence) {
      return;
    }
    activeEncryptionKey = await deriveConversationKey(contactPublicJwk);
  } catch (error) {
    encryptionError = error.message || "Não foi possível preparar a criptografia desta conversa.";
  }
  if (sequence !== conversationOpenSequence) {
    return;
  }
  try {
    await refreshBlockStatus(conversationId);
  } catch (error) {
    encryptionError = error.message || "Não foi possível verificar o bloqueio da conversa.";
  }
  if (sequence !== conversationOpenSequence) return;
  updateChatControls();
  await loadConversations();

  if (sequence !== conversationOpenSequence) {
    return;
  }
  const encryptionKey = activeEncryptionKey;
  refreshSidebarNotice(encryptionError, Boolean(encryptionError));
  const data = await localMessages(conversationId);
  await Promise.all(data.map((message) => addEncryptedMessage(message, encryptionKey, conversationId)));
  if (isActiveConversationVisible(conversationId)) {
    await markMessagesRead(conversationId);
  }
}

async function startConversation(publicId) {
  setNotice(elements.sidebarNotice, "");
  const { data: contacts, error: lookupError } = await supabaseClient.rpc("find_profile_by_public_id", {
    public_id_input: publicId,
  });
  if (lookupError) {
    throw lookupError;
  }
  if (!contacts || contacts.length === 0) {
    setNotice(elements.sidebarNotice, "Nenhuma conta encontrada para esse ID público.");
    return;
  }

  const contact = contacts[0];
  if (contact.id === currentUser.id) {
    setNotice(elements.sidebarNotice, "Esse é o ID público da sua própria conta.");
    return;
  }

  const [user1Id, user2Id] = currentUser.id < contact.id
    ? [currentUser.id, contact.id]
    : [contact.id, currentUser.id];
  let { data: conversation, error } = await supabaseClient
    .from("conversations")
    .select("id, user1_id, user2_id, created_at")
    .eq("user1_id", user1Id)
    .eq("user2_id", user2Id)
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!conversation) {
    const result = await supabaseClient
      .from("conversations")
      .insert({ user1_id: user1Id, user2_id: user2Id })
      .select("id, user1_id, user2_id, created_at")
      .single();
    conversation = result.data;
    error = result.error;
    if (error && error.code === "23505") {
      const retry = await supabaseClient
        .from("conversations")
        .select("id, user1_id, user2_id, created_at")
        .eq("user1_id", user1Id)
        .eq("user2_id", user2Id)
        .single();
      conversation = retry.data;
      error = retry.error;
    }
    if (error) {
      throw error;
    }
  }

  const db = await openLocalDatabase();
  const transaction = db.transaction("conversations", "readwrite");
  const done = idbTransaction(transaction);
  transaction.objectStore("conversations").put({ owner: currentUser.id, id: conversation.id, hidden: false });
  await done;
  let contactsError = "";
  try {
    await saveContacts([contact]);
  } catch (error) {
    contactsSyncPending = true;
    contactsError = error.message || "Não foi possível sincronizar o contato.";
  }
  await openConversation(conversation, contact);
  if (contactsError) setNotice(elements.sidebarNotice, contactsError, true);
  elements.contactPublicId.value = "";
}

function authRedirectUrl() {
  if (!["http:", "https:"].includes(window.location.protocol)) return undefined;
  return new URL(".", window.location.href).href;
}

function generateConfirmationToken() {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 32; i++) {
    token += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return token;
}

async function sendConfirmationEmail(email, purpose, name = null) {
  const token = generateConfirmationToken();
  const expiresAt = new Date(Date.now() + EMAIL_CONFIRMATION_TIMEOUT).toISOString();
  
  const confirmationLink = new URL(window.location.href);
  confirmationLink.searchParams.set('confirmEmail', token);
  confirmationLink.searchParams.set('purpose', purpose);
  
  const { error } = await supabaseClient
    .from('email_confirmations')
    .insert({
      email,
      token,
      purpose,
      expires_at: expiresAt,
      confirmed: false
    });
  
  if (error) throw new Error('Não foi possível registrar o pedido de confirmação de e-mail.');
  
  try {
    // Use Supabase Edge Function to send email via Resend
    const response = await fetch(
      'https://opbcgspoznvflzublycf.supabase.co/functions/v1/send-email',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: email,
          purpose: purpose,
          name: name,
          token: token,
          confirmationLink: confirmationLink.href
        })
      }
    );
    
    if (!response.ok) {
      throw new Error('Não foi possível enviar o e-mail de confirmação.');
    }
    
    console.log('Email de confirmação enviado com sucesso para:', email);
  } catch (error) {
    console.warn('Email service unavailable, using OTP fallback:', error.message);
  }
}

async function sendEmailCode(email, name) {
  const options = { shouldCreateUser: true, emailRedirectTo: authRedirectUrl() };
  if (name) options.data = { name };
  
  const { error: otpError } = await supabaseClient.auth.signInWithOtp({ email, options });
  if (otpError) throw otpError;
  
  try {
    await sendConfirmationEmail(email, name ? 'signup' : 'login', name);
  } catch (error) {
    console.warn('Could not send confirmation email:', error.message);
  }
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  if (!supabaseClient) {
    setNotice(elements.authNotice, "Configure a URL e a chave anon/public do Supabase em app.js.", true);
    return;
  }
  setNotice(elements.authNotice, "");
  setAuthBusy(true);
  try {
    const email = elements.authEmail.value.trim();
    if (!email || !elements.authEmail.validity.valid) {
      throw new Error("Informe um e-mail válido.");
    }

    if (authStage === "email") {
      const name = authMode === "signup" ? elements.authName.value.trim() : "";
      if (authMode === "signup" && !name) throw new Error("Informe seu nome.");
      await sendEmailCode(email, name);
      pendingOtpEmail = email;
      pendingOtpName = name;
      authStage = "code";
      elements.authEmail.readOnly = true;
      elements.authName.readOnly = true;
      elements.codeField.classList.remove("is-hidden");
      elements.authCode.required = true;
      elements.authResend.classList.remove("is-hidden");
      elements.authChangeEmail.classList.remove("is-hidden");
      elements.authSubmit.textContent = "Verificar código";
      setNotice(elements.authNotice, "Confira seu e-mail e digite o código recebido.");
      return;
    }

    const token = elements.authCode.value.replace(/\D/g, "").trim();
    if (token.length !== 6) throw new Error("Informe os 6 dígitos recebidos por e-mail.");
    const { data, error } = await supabaseClient.auth.verifyOtp({
      email: pendingOtpEmail, token, type: "email",
    });
    if (error) throw error;
    if (!data.session || !data.user) throw new Error("Não foi possível iniciar a sessão.");
    currentUser = data.user;
    await claimActiveSession();
    elements.authCode.value = "";
    await enterAuthenticatedApp();
    if (currentProfile && currentProfile.name === "Usuário" && !pendingOtpName) {
      showToast("Conta criada. Escolha seu nome no Perfil.");
    }
  } catch (error) {
    const notice = elements.appScreen.classList.contains("is-hidden") ? elements.authNotice : elements.sidebarNotice;
    setNotice(notice, error.message || "Não foi possível acessar sua conta.", true);
  } finally {
    setAuthBusy(false);
  }
}

async function resendEmailCode() {
  if (!pendingOtpEmail) return;
  setAuthBusy(true);
  try {
    await sendEmailCode(pendingOtpEmail, pendingOtpName);
    setNotice(elements.authNotice, "Código reenviado. Use o código mais recente.");
  } catch (error) {
    setNotice(elements.authNotice, error.message || "Não foi possível reenviar o código.", true);
  } finally {
    setAuthBusy(false);
  }
}

async function handleSearch(event) {
  event.preventDefault();
  try {
    const publicId = normalizePublicId(elements.contactPublicId.value);
    await startConversation(publicId);
  } catch (error) {
    refreshSidebarNotice(error.message || "Não foi possível buscar esse contato.", true);
  }
}

async function handleMessageSubmit(event) {
  event.preventDefault();
  const body = elements.messageInput.value.trim();
  const length = Array.from(body).length;
  if (!body) {
    return;
  }
  if (length > MAX_MESSAGE_LENGTH) {
    setNotice(elements.sidebarNotice, "A mensagem deve ter no máximo 1000 caracteres.", true);
    return;
  }
  if (!activeConversationId) {
    setNotice(elements.sidebarNotice, "Selecione uma conversa antes de enviar.", true);
    return;
  }
  if (!activeEncryptionKey) {
    setNotice(elements.sidebarNotice, "A chave desta conversa não está disponível neste dispositivo.", true);
    return;
  }
  if (!activeBlockStatus || activeBlockStatus.blocked_by_me || activeBlockStatus.blocked_by_contact) {
    setNotice(elements.sidebarNotice, "Não é possível enviar nesta conversa enquanto o bloqueio estiver ativo ou não puder ser verificado.", true);
    return;
  }

  elements.messageSubmit.disabled = true;
  const conversationId = activeConversationId;
  try {
    const encrypted = await encryptMessage(body, activeEncryptionKey, conversationId);
    const pendingMessageId = crypto.randomUUID();
    const message = {
      id: pendingMessageId,
      conversation_id: conversationId,
      sender_id: currentUser.id,
      body: encrypted.body,
      iv: encrypted.iv,
      created_at: new Date().toISOString(),
      delivered_at: null,
      read_at: null,
      pending: true,
    };
    await saveLocalMessage(message);
    await loadConversations();
    if (conversationId === activeConversationId) {
      messageById.set(pendingMessageId, { ...message, plaintext: body });
      renderMessages();
      elements.messageInput.value = "";
      updateCharacterCount();
    }
    await syncMailbox();
  } catch (error) {
    setNotice(elements.sidebarNotice, error.message || "Não foi possível enviar a mensagem.", true);
  } finally {
    if (conversationId === activeConversationId) {
      updateChatControls();
    }
  }
}

function updateCharacterCount() {
  const count = Array.from(elements.messageInput.value).length;
  elements.characterCount.textContent = `${count} / ${MAX_MESSAGE_LENGTH}`;
  elements.characterCount.classList.toggle("is-near-limit", count >= 900);
}

function formatAudioTime(seconds) {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

function stopAudioRecording() {
  if (audioRecorder && audioRecorder.state !== "inactive") audioRecorder.stop();
  if (audioStream) audioStream.getTracks().forEach((track) => track.stop());
  audioStream = null;
  window.clearInterval(audioTimer);
  audioTimer = null;
  elements.audioRecord.classList.remove("is-recording");
  elements.audioRecord.setAttribute("aria-label", "Gravar áudio");
  elements.audioTimer.classList.add("is-hidden");
}

async function toggleAudioRecording() {
  if (audioRecorder) {
    if (audioRecorder.state !== "inactive") stopAudioRecording();
    return;
  }
  if (!activeEncryptionKey || !currentUser || !activeConversationId || !activeBlockStatus
    || activeBlockStatus.blocked_by_me || activeBlockStatus.blocked_by_contact) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder !== "function") {
    setNotice(elements.sidebarNotice, "Gravação de áudio não disponível neste navegador ou WebView.", true);
    return;
  }
  if (typeof MediaRecorder.isTypeSupported !== "function") {
    setNotice(elements.sidebarNotice, "Não é possível verificar os formatos de áudio neste navegador.", true);
    return;
  }
  const mime = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"]
    .find((type) => MediaRecorder.isTypeSupported(type));
  if (!mime) {
    setNotice(elements.sidebarNotice, "Nenhum formato de gravação compatível está disponível.", true);
    return;
  }
  const conversationId = activeConversationId;
  const owner = currentUser.id;
  const key = activeEncryptionKey;
  elements.audioRecord.disabled = true;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 }, video: false });
    if (!currentUser || currentUser.id !== owner || activeConversationId !== conversationId) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    audioStream = stream;
    const recorder = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 16000 });
    audioRecorder = recorder;
    const chunks = [];
    let failed = false;
    recorder.addEventListener("dataavailable", (event) => { if (event.data.size) chunks.push(event.data); });
    recorder.addEventListener("error", (event) => {
      failed = true;
      setNotice(elements.sidebarNotice, event.error?.message || "Falha na gravação de áudio.", true);
      stopAudioRecording();
    });
    recorder.addEventListener("stop", () => {
      const elapsed = performance.now() - recordingStarted;
      stopAudioRecording();
      audioRecorder = null;
      if (failed || !currentUser || currentUser.id !== owner || activeConversationId !== conversationId
        || !activeBlockStatus || activeBlockStatus.blocked_by_me || activeBlockStatus.blocked_by_contact) return;
      if (elapsed > MAX_AUDIO_MS || !chunks.length) {
        setNotice(elements.sidebarNotice, "A gravação ultrapassou 30 segundos ou está vazia; grave novamente.", true);
        return;
      }
      void sendRecordedAudio(new Blob(chunks, { type: mime }), Math.max(1, Math.ceil(elapsed / 1000)), conversationId, key, owner)
        .catch((error) => setNotice(elements.sidebarNotice, error.message || "Não foi possível enviar o áudio.", true));
    }, { once: true });
    recordingStarted = performance.now();
    recorder.start();
    elements.audioRecord.classList.add("is-recording");
    elements.audioRecord.setAttribute("aria-label", "Parar e enviar áudio");
    elements.audioTimer.classList.remove("is-hidden");
    elements.audioTimer.textContent = "0:00";
    audioTimer = window.setInterval(() => {
      const elapsed = performance.now() - recordingStarted;
      elements.audioTimer.textContent = formatAudioTime(Math.min(30, elapsed / 1000));
      if (elapsed >= MAX_AUDIO_MS - 250) stopAudioRecording();
    }, 100);
  } catch (error) {
    if (audioStream) audioStream.getTracks().forEach((track) => track.stop());
    audioStream = null;
    audioRecorder = null;
    setNotice(elements.sidebarNotice, error.message || "Não foi possível acessar o microfone.", true);
  } finally {
    updateChatControls();
  }
}

async function sendRecordedAudio(blob, duration, conversationId, key, owner) {
  if (!blob.size || blob.size > MAX_AUDIO_BYTES) throw new Error("O áudio está vazio ou excede o tamanho permitido.");
  const audioIv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({
    name: "AES-GCM", iv: audioIv, additionalData: new TextEncoder().encode(conversationId),
  }, key, await blob.arrayBuffer());
  const metadata = await encryptMessage(JSON.stringify({ mime: blob.type, iv: bytesToBase64(audioIv) }), key, conversationId);
  if (!currentUser || currentUser.id !== owner) throw new Error("A conta mudou durante a gravação.");
  const id = crypto.randomUUID();
  const message = {
    id, conversation_id: conversationId, sender_id: owner, ...metadata,
    msg_type: "audio", audio_path: `${conversationId}/${id}`, audio_duration_sec: duration,
    created_at: new Date().toISOString(), delivered_at: null, read_at: null, pending: true,
  };
  await putAudio(id, blob, new Blob([encrypted], { type: "application/octet-stream" }), owner);
  try {
    if (!currentUser || currentUser.id !== owner) throw new Error("A conta mudou durante a gravação.");
    if (!await saveLocalMessage(message, false, owner)) throw new Error("Não foi possível salvar o áudio.");
  } catch (error) {
    try {
      await removeAudio(id, owner);
    } catch (cleanupError) {
      throw new Error(`${error.message} Não foi possível remover a cópia local: ${cleanupError.message}`);
    }
    throw error;
  }
  if (!currentUser || currentUser.id !== owner) return;
  await loadConversations();
  if (conversationId === activeConversationId) {
    messageById.set(id, { ...message, audioBlob: blob });
    renderMessages();
  }
  await syncMailbox();
}

function setEmojiPickerOpen(isOpen) {
  elements.emojiPicker.classList.toggle("is-hidden", !isOpen);
  elements.emojiToggle.setAttribute("aria-expanded", String(isOpen));
}

function initializeEmojiPicker() {
  const buttons = MESSAGE_EMOJIS.map((emoji) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "emoji-choice";
    button.textContent = emoji;
    button.setAttribute("aria-label", `Inserir ${emoji}`);
    button.addEventListener("click", () => {
      const input = elements.messageInput;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      const nextValue = `${input.value.slice(0, start)}${emoji}${input.value.slice(end)}`;
      if (Array.from(nextValue).length > MAX_MESSAGE_LENGTH) {
        setNotice(elements.sidebarNotice, "A mensagem deve ter no máximo 1000 caracteres.", true);
        return;
      }
      input.value = nextValue;
      const cursorPosition = start + emoji.length;
      input.setSelectionRange(cursorPosition, cursorPosition);
      updateCharacterCount();
      setEmojiPickerOpen(false);
    });
    return button;
  });
  elements.emojiPicker.replaceChildren(...buttons);
}

async function handleProfileSave(event) {
  event.preventDefault();
  const name = elements.profileName.value.trim();
  if (!name) {
    setNotice(elements.profileNotice, "Informe seu nome.", true);
    return;
  }

  const { data, error } = await supabaseClient
    .from("profiles")
    .update({ name, avatar_id: selectedAvatarId })
    .eq("id", currentUser.id)
    .select("id, name, public_id, public_key, avatar_id, active_session_id, sync_contacts_enabled")
    .single();

  if (error) {
    setNotice(elements.profileNotice, error.message, true);
    return;
  }
  currentProfile = data;
  setProfilePresentation(data);
  setNotice(elements.profileNotice, "Perfil atualizado.");
  await loadConversations();
  if (activeConversationId && activeContact) {
    const refreshedContact = await getConversationContact(activeConversationId);
    activeContact = refreshedContact;
    setAnimalAvatar(elements.chatAvatar, refreshedContact.avatar_id);
  }
}

async function updateContactSync() {
  const enabled = elements.syncContacts.checked;
  elements.syncContacts.disabled = true;
  try {
    const { data, error } = await supabaseClient.from("profiles")
      .update({ sync_contacts_enabled: enabled }).eq("id", currentUser.id)
      .select("id, name, public_id, public_key, avatar_id, active_session_id, sync_contacts_enabled").single();
    if (error) throw error;
    currentProfile = data;
    setProfilePresentation(data);
    if (enabled) {
      await restoreSavedContacts();
      await syncExistingContacts();
      contactsSyncPending = false;
      await loadConversations();
    }
    setNotice(elements.profileNotice, enabled ? "Sincronização de IDs ativada." : "Sincronização de IDs desativada.");
  } catch (error) {
    elements.syncContacts.checked = Boolean(currentProfile && currentProfile.sync_contacts_enabled);
    if (currentProfile && currentProfile.sync_contacts_enabled) contactsSyncPending = true;
    setNotice(elements.profileNotice, error.message || "Não foi possível atualizar a sincronização.", true);
  } finally {
    elements.syncContacts.disabled = false;
  }
}

async function clearSavedContacts() {
  if (!window.confirm("Remover os IDs salvos na conta? As conversas existentes não serão apagadas.")) return;
  elements.clearSavedContacts.disabled = true;
  try {
    const { error } = await supabaseClient.from("saved_contacts").delete().eq("owner_id", currentUser.id);
    if (error) throw error;
    contactsSyncPending = false;
    setNotice(elements.profileNotice, "IDs removidos do servidor. As conversas não foram apagadas.");
  } catch (error) {
    setNotice(elements.profileNotice, error.message || "Não foi possível limpar os IDs salvos.", true);
  } finally {
    elements.clearSavedContacts.disabled = false;
  }
}

function openProfile() {
  setNotice(elements.profileNotice, "");
  if (currentProfile) {
    setProfilePresentation(currentProfile);
  }
  elements.profileModal.classList.remove("is-hidden");
  elements.profileModal.classList.add("is-profile-fullscreen");
  document.body.classList.add("profile-open");
  void loadBlockedContacts().catch((error) => {
    setNotice(elements.profileNotice, error.message || "Não foi possível carregar os contatos bloqueados.", true);
  });

  if (!document.fullscreenEnabled || typeof elements.profileModal.requestFullscreen !== "function") {
    return;
  }
  profileNativeFullscreenRequested = true;
  try {
    Promise.resolve(elements.profileModal.requestFullscreen())
      .then(() => {
        if (!profileNativeFullscreenRequested && document.fullscreenElement === elements.profileModal) {
          return document.exitFullscreen().catch((error) => {
            console.warn("Não foi possível sair do modo de tela cheia nativo.", error);
          });
        }
      })
      .catch(() => {
        profileNativeFullscreenRequested = false;
        setNotice(elements.profileNotice, "Tela cheia do sistema indisponível; usando tela cheia do app.");
      });
  } catch {
    profileNativeFullscreenRequested = false;
    setNotice(elements.profileNotice, "Tela cheia do sistema indisponível; usando tela cheia do app.");
  }
}

function closeProfile() {
  const shouldExitNativeFullscreen = document.fullscreenElement === elements.profileModal;
  profileNativeFullscreenRequested = false;
  elements.profileModal.classList.add("is-hidden");
  elements.profileModal.classList.remove("is-profile-fullscreen");
  document.body.classList.remove("profile-open");
  if (shouldExitNativeFullscreen && typeof document.exitFullscreen === "function") {
    document.exitFullscreen().catch((error) => {
      console.warn("Não foi possível sair do modo de tela cheia nativo.", error);
    });
  }
}

async function handleCopyPublicId() {
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      throw new Error("A cópia automática não está disponível. Selecione o ID para copiá-lo manualmente.");
    }
    await navigator.clipboard.writeText(currentProfile.public_id);
    setNotice(elements.profileNotice, "ID público copiado.");
  } catch (error) {
    setNotice(elements.profileNotice, error.message || "Não foi possível copiar o ID público.", true);
  }
}

function resetAuthenticatedState() {
  conversationOpenSequence += 1;
  currentUser = null;
  currentProfile = null;
  currentKeyPair = null;
  activeSessionId = null;
  activeConversationId = null;
  activeConversation = null;
  activeContact = null;
  activeEncryptionKey = null;
  activeBlockStatus = null;
  messageById = new Map();
  messageStatusById = new Map();
  keyRecoveryWarning = "";
  keyRecoveryWarningIsError = false;
  presenceNotice = "";
  onlineUserIds.clear();
  pendingNotificationCount = 0;
  contactsSyncPending = false;
  refreshPresenceIndicators();
  elements.chatKeyFingerprint.textContent = "Chave indisponível";
  elements.messageInput.disabled = false;
  elements.messageSubmit.disabled = false;
  elements.emojiToggle.disabled = false;
  elements.audioRecord.disabled = true;
  setEmojiPickerOpen(false);
  elements.appToast.classList.remove("is-visible");
  elements.conversationList.replaceChildren();
  clearAudioPlayers();
  elements.messageList.replaceChildren();
  elements.conversationCount.textContent = "0";
  elements.authForm.reset();
  setAuthMode("login");
  showAuthentication();
}

async function terminateSupersededSession() {
  if (sessionTerminationInProgress) return sessionTerminationInProgress;
  const owner = currentUser && currentUser.id;
  const sessionId = activeSessionId;
  sessionTerminationInProgress = (async () => {
    stopAudioRecording();
    const failures = [];
    try {
      if (owner && localStorage.getItem(sessionStorageKey(owner)) === sessionId) {
        localStorage.removeItem(sessionStorageKey(owner));
      }
    } catch (error) {
      failures.push(error.message || "Falha ao limpar a sessão local.");
    }
    resetAuthenticatedState();
    setNotice(elements.authNotice, "Sua conta foi conectada em outro dispositivo.", true);
    try {
      const error = await stopPresence();
      if (error) failures.push(error);
    } catch (error) {
      failures.push(error.message || "Falha ao encerrar presença.");
    }
    try {
      await closeRealtimeChannel();
    } catch (error) {
      failures.push(error.message || "Falha ao encerrar canal de conversa.");
    }
    try {
      const eventsError = await closeMessageEventsChannel();
      if (eventsError) failures.push(eventsError);
    } catch (error) {
      failures.push(error.message || "Falha ao encerrar canal de mensagens.");
    }
    try {
      await closeSessionChannel();
    } catch (error) {
      failures.push(error.message || "Falha ao encerrar canal de sessão.");
    }
    try {
      const { error } = await supabaseClient.auth.signOut({ scope: "local" });
      if (error) failures.push(error.message);
    } catch (error) {
      failures.push(error.message || "Falha ao encerrar autenticação.");
    }
    if (failures.length) {
      setNotice(elements.authNotice, `Sua conta foi conectada em outro dispositivo. Falha ao encerrar a sessão: ${failures.join(" ")}`, true);
    }
  })();
  try {
    await sessionTerminationInProgress;
  } finally {
    sessionTerminationInProgress = null;
  }
}

async function handleSignOut() {
  stopAudioRecording();
  if (syncInProgress) {
    try {
      await syncInProgress;
    } catch (error) {
      setNotice(elements.profileNotice, error.message || "Não foi possível concluir a sincronização.", true);
      return;
    }
  }
  const owner = currentUser && currentUser.id;
  const sessionId = activeSessionId;
  const presenceStopError = await stopPresence();
  const { error } = await supabaseClient.auth.signOut({ scope: "local" });
  if (error) {
    startPresence();
    setNotice(elements.profileNotice, error.message, true);
    return;
  }
  await closeRealtimeChannel();
  const messageEventsStopError = await closeMessageEventsChannel();
  let sessionStopError = "";
  try {
    await closeSessionChannel();
  } catch (error) {
    sessionStopError = error.message || "Não foi possível encerrar o canal de sessão.";
  }
  if (owner && localStorage.getItem(sessionStorageKey(owner)) === sessionId) {
    localStorage.removeItem(sessionStorageKey(owner));
  }
  resetAuthenticatedState();
  const cleanupErrors = [presenceStopError, messageEventsStopError, sessionStopError].filter(Boolean);
  if (cleanupErrors.length) {
    setNotice(elements.authNotice, `Sessão encerrada, mas ${cleanupErrors.join(" ")}`, true);
  }
}

function configureEvents() {
  initializeAvatarPicker();
  initializeEmojiPicker();
  elements.loginTab.addEventListener("click", () => setAuthMode("login"));
  elements.signupTab.addEventListener("click", () => setAuthMode("signup"));
  elements.authForm.addEventListener("submit", (event) => void handleAuthSubmit(event));
  elements.authCode.addEventListener("input", () => {
    elements.authCode.value = elements.authCode.value.replace(/\D/g, "").slice(0, 6);
  });
  elements.authResend.addEventListener("click", () => void resendEmailCode());
  elements.authChangeEmail.addEventListener("click", () => setAuthMode(authMode));
  elements.audioRecord.addEventListener("click", () => void toggleAudioRecording());
  elements.searchForm.addEventListener("submit", (event) => void handleSearch(event));
  elements.messageForm.addEventListener("submit", (event) => void handleMessageSubmit(event));
  elements.messageInput.addEventListener("input", updateCharacterCount);
  elements.messageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      elements.messageForm.requestSubmit();
    }
  });
  elements.profileOpen.addEventListener("click", () => {
    openProfile();
  });
  elements.chatBlockToggle.addEventListener("click", () => void toggleContactBlock());
  elements.profileClose.addEventListener("click", closeProfile);
  elements.profileModal.addEventListener("click", (event) => {
    if (event.target === elements.profileModal) {
      closeProfile();
    }
  });
  elements.profileForm.addEventListener("submit", (event) => void handleProfileSave(event));
  elements.syncContacts.addEventListener("change", () => void updateContactSync());
  elements.clearSavedContacts.addEventListener("click", () => void clearSavedContacts());
  elements.profileCopyId.addEventListener("click", () => void handleCopyPublicId());
  elements.signOut.addEventListener("click", () => void handleSignOut());
  elements.emojiToggle.addEventListener("click", () => {
    setEmojiPickerOpen(elements.emojiPicker.classList.contains("is-hidden"));
  });
  document.addEventListener("click", (event) => {
    if (!elements.emojiPicker.contains(event.target) && !elements.emojiToggle.contains(event.target)) {
      setEmojiPickerOpen(false);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }
    if (!elements.emojiPicker.classList.contains("is-hidden")) {
      setEmojiPickerOpen(false);
    } else if (!elements.profileModal.classList.contains("is-hidden")) {
      closeProfile();
    }
  });
  document.addEventListener("fullscreenchange", () => {
    if (profileNativeFullscreenRequested && document.fullscreenElement !== elements.profileModal) {
      closeProfile();
    }
  });
  elements.chatBack.addEventListener("click", () => {
    stopAudioRecording();
    elements.messageList.querySelectorAll("audio").forEach((audio) => audio.pause());
    setEmojiPickerOpen(false);
    document.querySelector(".app-shell").classList.remove("chat-open");
  });
  window.addEventListener("pagehide", () => {
    stopAudioRecording();
    void stopPresence();
    void closeMessageEventsChannel();
    void closeSessionChannel().catch((error) => console.warn("Falha ao encerrar o canal de sessão.", error));
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && currentUser) {
      startPresence();
      startMessageEvents();
      startSessionChannel();
      void checkActiveSession().then((valid) => valid && syncMailbox()).catch((error) => {
        setNotice(elements.sidebarNotice, error.message || "Não foi possível verificar a sessão.", true);
      });
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") stopAudioRecording();
    if (document.visibilityState === "visible") {
      void checkActiveSession().then((valid) => valid && syncMailbox()).catch((error) => {
        setNotice(elements.sidebarNotice, error.message || "Não foi possível verificar a sessão.", true);
      });
      if (pendingNotificationCount > 0) {
        const count = pendingNotificationCount;
        pendingNotificationCount = 0;
        showToast(count === 1 ? "Você recebeu uma nova mensagem." : `Você recebeu ${count} novas mensagens.`);
      }
    }
  });
  const checkAndSync = () => {
    void checkActiveSession().then((valid) => valid && syncMailbox()).catch((error) => {
      if (currentUser) setNotice(elements.sidebarNotice, error.message || "Não foi possível verificar a sessão.", true);
    });
  };
  window.addEventListener("online", checkAndSync);
  window.setInterval(checkAndSync, SYNC_INTERVAL_MS);
}

async function handleEmailConfirmation() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('confirmEmail');
  const purpose = params.get('purpose');
  
  if (!token || !purpose) return;
  
  try {
    setNotice(elements.authNotice, "Verificando confirmação de e-mail...");
    
    const { data, error } = await supabaseClient
      .from('email_confirmations')
      .select('*')
      .eq('token', token)
      .eq('purpose', purpose)
      .single();
    
    if (error || !data) {
      throw new Error('Token de confirmação inválido ou expirado.');
    }
    
    if (new Date(data.expires_at) < new Date()) {
      throw new Error('Token de confirmação expirou. Solicite um novo.');
    }
    
    if (data.confirmed) {
      throw new Error('Este e-mail já foi confirmado.');
    }
    
    const { error: updateError } = await supabaseClient
      .from('email_confirmations')
      .update({ confirmed: true })
      .eq('id', data.id);
    
    if (updateError) throw updateError;
    
    if (purpose === 'signup') {
      setNotice(elements.authNotice, 'E-mail confirmado com sucesso! Agora você pode entrar.', false);
      elements.authEmail.value = data.email;
      switchAuthMode('login');
    } else if (purpose === 'login') {
      setNotice(elements.authNotice, 'Login confirmado! Bem-vindo de volta.', false);
      elements.authEmail.value = data.email;
      switchAuthMode('login');
    }
    
    window.history.replaceState({}, document.title, window.location.pathname);
  } catch (error) {
    setNotice(elements.authNotice, error.message || 'Erro ao confirmar e-mail.', true);
    window.history.replaceState({}, document.title, window.location.pathname);
  }
}

async function initialize() {
  configureEvents();
  updateCharacterCount();
  
  if (
    SUPABASE_URL.includes("SEU-PROJETO")
    || SUPABASE_ANON_KEY === "SUA_CHAVE_ANON_PUBLICA"
  ) {
    setNotice(elements.authNotice, "Configure a URL e a chave anon/public do seu projeto Supabase em app.js.", true);
    return;
  }
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    setNotice(elements.authNotice, "Não foi possível carregar o Supabase JS. Verifique sua conexão.", true);
    return;
  }

  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  
  await handleEmailConfirmation();
  
  try {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) {
      throw error;
    }
    if (!data.session) {
      return;
    }

    currentUser = data.session.user;
    activeSessionId = localStorage.getItem(sessionStorageKey(currentUser.id));
    if (!activeSessionId) {
      const result = await supabaseClient.auth.signOut({ scope: "local" });
      currentUser = null;
      if (result.error) throw result.error;
      setNotice(elements.authNotice, "Entre novamente usando o código enviado por e-mail.");
      return;
    }
    startSessionChannel();
    if (!await checkActiveSession()) return;
    await enterAuthenticatedApp();
  } catch (error) {
    const notice = elements.appScreen.classList.contains("is-hidden") ? elements.authNotice : elements.sidebarNotice;
    setNotice(notice, error.message || "Não foi possível carregar seu perfil.", true);
  }
}

void initialize();
