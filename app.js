// Configure estes dois valores com a URL do projeto e a chave anon/public do Supabase.
const SUPABASE_URL = "https://opbcgspoznvflzublycf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_SmB5JdcSX1x9raCsrSTVCw_inAWduxv";

const PHONE_PATTERN = /^55\d{10,11}$/;
const PUBLIC_ID_PATTERN = /^KM-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
const MAX_MESSAGE_LENGTH = 1000;
const MESSAGE_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const MESSAGE_EXPIRY_CHECK_MS = 5 * 60 * 1000;
const elements = {
  authScreen: document.querySelector("#auth-screen"),
  appScreen: document.querySelector("#app-screen"),
  authForm: document.querySelector("#auth-form"),
  authName: document.querySelector("#auth-name"),
  authPhone: document.querySelector("#auth-phone"),
  authPassword: document.querySelector("#auth-password"),
  nameField: document.querySelector("#name-field"),
  authSubmit: document.querySelector("#auth-submit"),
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
  realtimeIndicator: document.querySelector("#realtime-indicator"),
  messageList: document.querySelector("#message-list"),
  messageForm: document.querySelector("#message-form"),
  messageInput: document.querySelector("#message-input"),
  messageSubmit: document.querySelector("#message-submit"),
  characterCount: document.querySelector("#character-count"),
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
  profileNotice: document.querySelector("#profile-notice"),
  profileKeyFingerprint: document.querySelector("#profile-key-fingerprint"),
  keyBackupText: document.querySelector("#key-backup-text"),
  exportKey: document.querySelector("#export-key"),
  importKey: document.querySelector("#import-key"),
  keyBackupNotice: document.querySelector("#key-backup-notice"),
  signOut: document.querySelector("#sign-out"),
};

let supabaseClient = null;
let authMode = "login";
let currentUser = null;
let currentProfile = null;
let currentKeyPair = null;
let activeConversationId = null;
let activeConversation = null;
let activeContact = null;
let activeEncryptionKey = null;
let realtimeChannel = null;
let presenceChannel = null;
let onlineUserIds = new Set();
let messageById = new Map();
let keyRecoveryWarning = "";
let keyRecoveryWarningIsError = false;
let presenceNotice = "";
let conversationOpenSequence = 0;

const MESSAGE_UNAVAILABLE = "[Mensagem criptografada indisponível neste dispositivo]";
const KEY_STORAGE_PREFIX = "zaptexto.ecdh.p256.v1:";

function setNotice(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("is-error", isError);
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

function normalizePhone(value) {
  const digits = String(value).replace(/\D/g, "");
  let phone;

  if (digits.length === 10 || digits.length === 11) {
    phone = `55${digits}`;
  } else if (PHONE_PATTERN.test(digits)) {
    phone = digits;
  } else {
    throw new Error("Informe um telefone brasileiro válido com DDD.");
  }

  return phone;
}

function normalizePublicId(value) {
  const publicId = String(value).trim().toUpperCase();
  if (!PUBLIC_ID_PATTERN.test(publicId)) {
    throw new Error("Informe um ID público no formato KM-ABC234.");
  }
  return publicId;
}

function phoneToEmail(phone) {
  return `${phone}@zaptexto.local`;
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
    throw new Error("A chave de backup não é uma chave privada ECDH P-256 válida.");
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

async function updateOwnKeyFingerprint() {
  if (!currentKeyPair) {
    elements.profileKeyFingerprint.textContent = "Chave ainda não disponível";
    return;
  }
  elements.profileKeyFingerprint.textContent = await fingerprintForPublicJwk(currentKeyPair.publicJwk);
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
      throw new Error("A chave privada local está inválida. Importe um backup para recuperar as mensagens.");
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
      keyRecoveryWarning = "Uma nova chave foi criada neste dispositivo. Mensagens antigas só poderão ser lidas se você importar o backup da chave anterior.";
    }
  }

  const keyPair = await importPrivateJwk(privateJwk);
  await publishPublicKey(keyPair.publicJwk);
  currentKeyPair = keyPair;
  await updateOwnKeyFingerprint();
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
    throw new Error("Sua chave privada não está disponível. Importe um backup no seu perfil.");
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
  elements.profileModal.classList.add("is-hidden");
  document.querySelector(".app-shell").classList.remove("chat-open");
  elements.activeChat.classList.add("is-hidden");
  elements.emptyChat.classList.remove("is-hidden");
}

function setAuthMode(mode) {
  authMode = mode;
  const isSignup = mode === "signup";
  elements.nameField.classList.toggle("is-hidden", !isSignup);
  elements.authName.required = isSignup;
  elements.authPassword.autocomplete = isSignup ? "new-password" : "current-password";
  elements.authSubmit.textContent = isSignup ? "Criar conta" : "Entrar";
  elements.loginTab.classList.toggle("is-active", !isSignup);
  elements.signupTab.classList.toggle("is-active", isSignup);
  elements.loginTab.setAttribute("aria-selected", String(!isSignup));
  elements.signupTab.setAttribute("aria-selected", String(isSignup));
  setNotice(elements.authNotice, "");
}

function setProfilePresentation(profile) {
  const first = initials(profile.name);
  elements.profileInitial.textContent = first;
  elements.profileModalInitial.textContent = first;
  elements.profileDisplayName.textContent = profile.name;
  elements.profilePublicId.textContent = profile.public_id;
  elements.profileName.value = profile.name;
  elements.profilePresence.dataset.userId = currentUser.id;
  elements.profileHeaderPresenceDot.dataset.userId = currentUser.id;
  elements.profileModalPresenceDot.dataset.userId = currentUser.id;
  refreshPresenceIndicators();
}

async function loadProfile() {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id, name, public_id, public_key")
    .eq("id", currentUser.id)
    .single();

  if (error) {
    throw error;
  }
  currentProfile = data;
  setProfilePresentation(data);
}

async function enterAuthenticatedApp() {
  await loadProfile();
  showAuthenticatedApp();
  keyRecoveryWarning = "";
  keyRecoveryWarningIsError = false;
  presenceNotice = "";
  try {
    await initializeKeyPair();
  } catch (error) {
    keyRecoveryWarning = error.message || "Não foi possível inicializar a criptografia neste dispositivo.";
    keyRecoveryWarningIsError = true;
  }
  startPresence();
  await loadConversations();
  refreshSidebarNotice();
}

function makeConversationItem(conversation, contact) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "conversation-item";
  button.dataset.conversationId = conversation.id;
  if (conversation.id === activeConversationId) {
    button.classList.add("is-selected");
  }

  const avatarWrap = document.createElement("span");
  avatarWrap.className = "avatar-presence";

  const avatar = document.createElement("span");
  avatar.className = "avatar";
  avatar.textContent = initials(contact.name);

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
  button.append(avatarWrap, details);
  button.addEventListener("click", () => {
    void openConversation(conversation, contact);
  });
  return button;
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

async function loadConversations() {
  setNotice(elements.sidebarNotice, "");
  const { data: conversations, error } = await supabaseClient
    .from("conversations")
    .select("id, user1_id, user2_id, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    setNotice(elements.sidebarNotice, error.message, true);
    return;
  }

  try {
    const items = await Promise.all(
      conversations.map(async (conversation) => ({
        conversation,
        contact: await getConversationContact(conversation.id),
      })),
    );
    elements.conversationList.replaceChildren(
      ...items.map(({ conversation, contact }) => makeConversationItem(conversation, contact)),
    );
    elements.conversationCount.textContent = String(items.length);
    refreshSidebarNotice();
  } catch (error) {
    setNotice(elements.sidebarNotice, error.message || "Erro ao carregar conversas.", true);
  }
}

function isMessageExpired(message, now = Date.now()) {
  const createdAt = message && typeof message.created_at === "string"
    ? Date.parse(message.created_at)
    : NaN;
  return !Number.isFinite(createdAt) || createdAt < now - MESSAGE_RETENTION_MS;
}

function pruneExpiredMessages(now = Date.now()) {
  let removedMessages = false;
  for (const [messageId, message] of messageById) {
    if (isMessageExpired(message, now)) {
      messageById.delete(messageId);
      removedMessages = true;
    }
  }
  return removedMessages;
}

function refreshMessageExpiration() {
  if (pruneExpiredMessages()) {
    renderMessages();
  }
}

function renderMessages() {
  pruneExpiredMessages();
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

    const body = document.createElement("p");
    body.className = "message-body";
    body.textContent = message.plaintext;

    const time = document.createElement("time");
    time.className = "message-time";
    time.dateTime = message.created_at;
    time.textContent = formatTime(message.created_at);

    bubble.append(body, time);
    row.append(bubble);
    return row;
  });
  elements.messageList.replaceChildren(...nodes);
  elements.messageList.scrollTop = elements.messageList.scrollHeight;
}

async function addEncryptedMessage(message, encryptionKey, conversationId) {
  if (
    !message
    || message.conversation_id !== activeConversationId
    || !message.id
    || isMessageExpired(message)
  ) {
    return;
  }
  let plaintext = MESSAGE_UNAVAILABLE;
  if (message.iv && encryptionKey) {
    try {
      plaintext = await decryptMessage(message, encryptionKey, conversationId);
    } catch {
      plaintext = MESSAGE_UNAVAILABLE;
    }
  }
  if (conversationId !== activeConversationId || isMessageExpired(message)) {
    return;
  }
  messageById.set(message.id, { ...message, plaintext });
  renderMessages();
}

async function closeRealtimeChannel() {
  if (realtimeChannel) {
    await supabaseClient.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
}

async function openConversation(conversation, contact) {
  refreshMessageExpiration();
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
  messageById = new Map();
  elements.messageList.replaceChildren();
  elements.messageInput.value = "";
  elements.messageInput.disabled = true;
  elements.messageSubmit.disabled = true;
  updateCharacterCount();
  elements.chatAvatar.textContent = initials(contact.name);
  elements.chatContactName.textContent = contact.name;
  elements.chatContactPublicId.textContent = contact.public_id;
  elements.chatPresence.dataset.userId = contact.id;
  elements.chatAvatarPresenceDot.dataset.userId = contact.id;
  refreshPresenceIndicators();
  elements.chatKeyFingerprint.textContent = "Chave indisponível";
  elements.emptyChat.classList.add("is-hidden");
  elements.activeChat.classList.remove("is-hidden");
  elements.realtimeIndicator.classList.remove("is-connected", "is-error");
  elements.realtimeIndicator.setAttribute("aria-label", "Conectando");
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
  elements.messageInput.disabled = !activeEncryptionKey;
  elements.messageSubmit.disabled = !activeEncryptionKey;
  await loadConversations();

  if (sequence !== conversationOpenSequence) {
    return;
  }
  const encryptionKey = activeEncryptionKey;
  refreshSidebarNotice(encryptionError, Boolean(encryptionError));
  realtimeChannel = supabaseClient
    .channel(`messages:${conversationId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => void addEncryptedMessage(payload.new, encryptionKey, conversationId),
    )
    .subscribe((status) => {
      if (conversationId !== activeConversationId) {
        return;
      }
      if (status === "SUBSCRIBED") {
        elements.realtimeIndicator.classList.add("is-connected");
        elements.realtimeIndicator.classList.remove("is-error");
        elements.realtimeIndicator.setAttribute("aria-label", "Conectado em tempo real");
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        elements.realtimeIndicator.classList.add("is-error");
        elements.realtimeIndicator.classList.remove("is-connected");
        elements.realtimeIndicator.setAttribute("aria-label", "Falha na conexão em tempo real");
        setNotice(elements.sidebarNotice, "Falha na conexão em tempo real. Verifique o Realtime no Supabase.", true);
      }
    });

  const { data, error } = await supabaseClient
    .from("messages")
    .select("id, conversation_id, sender_id, body, iv, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (conversationId !== activeConversationId) {
    return;
  }
  if (error) {
    setNotice(elements.sidebarNotice, error.message, true);
    return;
  }
  data.forEach((message) => void addEncryptedMessage(message, encryptionKey, conversationId));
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

  await openConversation(conversation, contact);
  elements.contactPublicId.value = "";
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  if (!supabaseClient) {
    setNotice(elements.authNotice, "Configure a URL e a chave anon/public do Supabase em app.js.", true);
    return;
  }
  setNotice(elements.authNotice, "");
  elements.authSubmit.disabled = true;
  try {
    const phone = normalizePhone(elements.authPhone.value);
    const email = phoneToEmail(phone);
    const password = elements.authPassword.value;

    if (authMode === "signup") {
      const name = elements.authName.value.trim();
      if (!name) {
        throw new Error("Informe seu nome.");
      }
      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: { name, phone },
        },
      });
      if (error) {
        throw error;
      }
      if (!data.session) {
        setNotice(
          elements.authNotice,
          "Conta criada. Para entrar com telefone, desative a confirmação de e-mail em Authentication → Providers → Email no Supabase.",
        );
        return;
      }
      currentUser = data.user;
    } else {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) {
        throw error;
      }
      currentUser = data.user;
    }

    await enterAuthenticatedApp();
  } catch (error) {
    setNotice(elements.authNotice, error.message || "Não foi possível acessar sua conta.", true);
  } finally {
    elements.authSubmit.disabled = false;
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
    setNotice(elements.sidebarNotice, "A chave desta conversa não está disponível. Importe seu backup ou peça ao contato para configurar a chave.", true);
    return;
  }

  elements.messageSubmit.disabled = true;
  const conversationId = activeConversationId;
  try {
    const encrypted = await encryptMessage(body, activeEncryptionKey, conversationId);
    const { data, error } = await supabaseClient
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: currentUser.id,
        body: encrypted.body,
        iv: encrypted.iv,
      })
      .select("id, conversation_id, sender_id, body, iv, created_at")
      .single();

    if (error) {
      setNotice(elements.sidebarNotice, error.message, true);
    } else if (conversationId === activeConversationId) {
      messageById.set(data.id, { ...data, plaintext: body });
      renderMessages();
      elements.messageInput.value = "";
      updateCharacterCount();
      setNotice(elements.sidebarNotice, "");
    }
  } catch (error) {
    setNotice(elements.sidebarNotice, error.message || "Não foi possível enviar a mensagem.", true);
  } finally {
    if (conversationId === activeConversationId) {
      elements.messageInput.disabled = !activeEncryptionKey;
      elements.messageSubmit.disabled = !activeEncryptionKey;
      elements.messageInput.focus();
    }
  }
}

function updateCharacterCount() {
  const count = Array.from(elements.messageInput.value).length;
  elements.characterCount.textContent = `${count} / ${MAX_MESSAGE_LENGTH}`;
  elements.characterCount.classList.toggle("is-near-limit", count >= 900);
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
    .update({ name })
    .eq("id", currentUser.id)
    .select("id, name, public_id, public_key")
    .single();

  if (error) {
    setNotice(elements.profileNotice, error.message, true);
    return;
  }
  currentProfile = data;
  setProfilePresentation(data);
  setNotice(elements.profileNotice, "Nome atualizado.");
  await loadConversations();
  if (activeConversationId && activeContact) {
    const refreshedContact = await getConversationContact(activeConversationId);
    activeContact = refreshedContact;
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

function handleKeyExport() {
  if (!currentKeyPair) {
    setNotice(elements.keyBackupNotice, "Nenhuma chave privada está disponível neste dispositivo.", true);
    return;
  }
  elements.keyBackupText.value = JSON.stringify(currentKeyPair.privateJwk, null, 2);
  elements.keyBackupText.focus();
  elements.keyBackupText.select();
  setNotice(elements.keyBackupNotice, "Backup pronto. Copie e guarde este texto em local seguro; qualquer pessoa com ele pode ler suas mensagens.");
}

async function handleKeyImport() {
  setNotice(elements.keyBackupNotice, "");
  elements.importKey.disabled = true;
  let previousStoredKey = null;
  let storageKey = "";
  try {
    let backup;
    try {
      backup = JSON.parse(elements.keyBackupText.value);
    } catch {
      throw new Error("Cole um backup válido em JSON/JWK.");
    }
    const privateJwk = backup && backup.privateKey ? backup.privateKey : backup;
    const importedPair = await importPrivateJwk(privateJwk);
    const storageValue = JSON.stringify(privateJwk);
    storageKey = keyStorageKey();
    previousStoredKey = localStorage.getItem(storageKey);
    localStorage.setItem(storageKey, storageValue);
    try {
      await publishPublicKey(importedPair.publicJwk);
    } catch (error) {
      if (previousStoredKey === null) {
        localStorage.removeItem(storageKey);
      } else {
        localStorage.setItem(storageKey, previousStoredKey);
      }
      throw error;
    }

    currentKeyPair = importedPair;
    keyRecoveryWarning = "";
    keyRecoveryWarningIsError = false;
    await updateOwnKeyFingerprint();
    refreshSidebarNotice();
    setNotice(elements.keyBackupNotice, "Chave importada. As mensagens compatíveis com este backup já podem ser lidas.");
    if (activeConversation && activeContact) {
      await openConversation(activeConversation, activeContact);
    }
  } catch (error) {
    setNotice(elements.keyBackupNotice, error.message || "Não foi possível importar a chave.", true);
  } finally {
    elements.importKey.disabled = false;
  }
}

async function handleSignOut() {
  const presenceStopError = await stopPresence();
  const { error } = await supabaseClient.auth.signOut();
  if (error) {
    startPresence();
    setNotice(elements.profileNotice, error.message, true);
    return;
  }
  await closeRealtimeChannel();
  currentUser = null;
  currentProfile = null;
  currentKeyPair = null;
  activeConversationId = null;
  activeConversation = null;
  activeContact = null;
  activeEncryptionKey = null;
  messageById = new Map();
  keyRecoveryWarning = "";
  keyRecoveryWarningIsError = false;
  presenceNotice = "";
  onlineUserIds.clear();
  refreshPresenceIndicators();
  elements.keyBackupText.value = "";
  elements.profileKeyFingerprint.textContent = "Chave ainda não disponível";
  elements.chatKeyFingerprint.textContent = "Chave indisponível";
  setNotice(elements.keyBackupNotice, "");
  elements.messageInput.disabled = false;
  elements.messageSubmit.disabled = false;
  elements.conversationList.replaceChildren();
  elements.messageList.replaceChildren();
  elements.conversationCount.textContent = "0";
  elements.authForm.reset();
  setAuthMode("login");
  showAuthentication();
  if (presenceStopError) {
    setNotice(elements.authNotice, `Sessão encerrada, mas ${presenceStopError}`, true);
  }
}

function configureEvents() {
  elements.loginTab.addEventListener("click", () => setAuthMode("login"));
  elements.signupTab.addEventListener("click", () => setAuthMode("signup"));
  elements.authForm.addEventListener("submit", (event) => void handleAuthSubmit(event));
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
    setNotice(elements.profileNotice, "");
    elements.profileModal.classList.remove("is-hidden");
    elements.profileName.focus();
  });
  elements.profileClose.addEventListener("click", () => elements.profileModal.classList.add("is-hidden"));
  elements.profileModal.addEventListener("click", (event) => {
    if (event.target === elements.profileModal) {
      elements.profileModal.classList.add("is-hidden");
    }
  });
  elements.profileForm.addEventListener("submit", (event) => void handleProfileSave(event));
  elements.profileCopyId.addEventListener("click", () => void handleCopyPublicId());
  elements.exportKey.addEventListener("click", handleKeyExport);
  elements.importKey.addEventListener("click", () => void handleKeyImport());
  elements.signOut.addEventListener("click", () => void handleSignOut());
  elements.chatBack.addEventListener("click", () => {
    document.querySelector(".app-shell").classList.remove("chat-open");
  });
  window.addEventListener("pagehide", () => {
    void stopPresence();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      refreshMessageExpiration();
    }
  });
  window.setInterval(refreshMessageExpiration, MESSAGE_EXPIRY_CHECK_MS);
  refreshMessageExpiration();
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
  try {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) {
      throw error;
    }
    if (!data.session) {
      return;
    }

    currentUser = data.session.user;
    await enterAuthenticatedApp();
  } catch (error) {
    setNotice(elements.authNotice, error.message || "Não foi possível carregar seu perfil.", true);
  }
}

void initialize();
