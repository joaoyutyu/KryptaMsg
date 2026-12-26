// Configure estes dois valores com a URL do projeto e a chave anon/public do Supabase.
const SUPABASE_URL = "https://opbcgspoznvflzublycf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_SmB5JdcSX1x9raCsrSTVCw_inAWduxv";

const PHONE_PATTERN = /^55\d{10,11}$/;
const PUBLIC_ID_PATTERN = /^KM-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
const MAX_MESSAGE_LENGTH = 1000;
const MESSAGE_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const MESSAGE_EXPIRY_CHECK_MS = 5 * 60 * 1000;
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
  emojiToggle: document.querySelector("#emoji-toggle"),
  emojiPicker: document.querySelector("#emoji-picker"),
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
let messageEventsChannel = null;
let presenceChannel = null;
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
const handledConversationDeletes = new Set();

const MESSAGE_UNAVAILABLE = "[Mensagem criptografada indisponível neste dispositivo]";
const KEY_STORAGE_PREFIX = "zaptexto.ecdh.p256.v1:";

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
  setAnimalAvatar(elements.profileInitial, profile.avatar_id);
  selectProfileAvatar(profile.avatar_id);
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
    .select("id, name, public_id, public_key, avatar_id")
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
  startMessageEvents();
  await loadConversations();
  refreshSidebarNotice();
}

function makeConversationItem(conversation, contact) {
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
      messageStatusById.delete(messageId);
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
  return { state: "sent", label: "Salva no servidor; aguardando visualização" };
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

  menu.append(copyButton, deleteButton);
  actions.append(summary, menu);
  return actions;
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
      if (!message.pending) {
        footer.append(createMessageActions(message));
      }
    }

    bubble.append(body, footer);
    row.append(bubble);
    return row;
  });
  elements.messageList.replaceChildren(...nodes);
  elements.messageList.scrollTop = elements.messageList.scrollHeight;
}

function updateMessageStatus(message) {
  if (
    !message
    || !message.id
    || message.conversation_id !== activeConversationId
    || isMessageExpired(message)
  ) {
    return;
  }
  const status = {
    delivered_at: message.delivered_at,
    read_at: message.read_at,
  };
  messageStatusById.set(message.id, status);
  const existing = messageById.get(message.id);
  if (existing) {
    messageById.set(message.id, { ...existing, ...status });
    renderMessages();
  }
}

function handleMessageDeleted(message) {
  if (!message || !message.id) {
    return;
  }
  const wasVisible = messageById.delete(message.id);
  messageStatusById.delete(message.id);
  if (wasVisible) {
    renderMessages();
  }
}

async function copyMessageText(messageId) {
  const message = messageById.get(messageId);
  if (!message || message.pending) {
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
  if (!message || message.pending || message.sender_id !== currentUser.id) {
    return;
  }

  const { data, error } = await supabaseClient
    .from("messages")
    .delete()
    .eq("id", messageId)
    .select("id")
    .maybeSingle();
  if (error) {
    setNotice(elements.sidebarNotice, error.message || "Não foi possível apagar a mensagem.", true);
    return;
  }
  if (!data) {
    setNotice(elements.sidebarNotice, "A mensagem não existe ou não pode ser apagada.", true);
    return;
  }
  messageById.delete(messageId);
  messageStatusById.delete(messageId);
  renderMessages();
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

async function markMessagesDelivered(conversationId) {
  if (!currentUser || !conversationId) {
    return;
  }
  try {
    const { error } = await supabaseClient.rpc("mark_messages_delivered", {
      conversation_uuid: conversationId,
    });
    if (error) {
      throw error;
    }
  } catch (error) {
    setNotice(elements.sidebarNotice, error.message || "Não foi possível confirmar a entrega.", true);
  }
}

async function markMessagesRead(conversationId) {
  if (!currentUser || !conversationId) {
    return;
  }
  try {
    const { error } = await supabaseClient.rpc("mark_messages_read", {
      conversation_uuid: conversationId,
    });
    if (error) {
      throw error;
    }
  } catch (error) {
    setNotice(elements.sidebarNotice, error.message || "Não foi possível confirmar a leitura.", true);
  }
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

function handleIncomingMessageRealtime(message) {
  if (!currentUser || !message || message.sender_id === currentUser.id || !message.conversation_id) {
    return;
  }
  const conversationIsVisible = isActiveConversationVisible(message.conversation_id);
  if (conversationIsVisible) {
    void markMessagesRead(message.conversation_id);
  } else {
    void markMessagesDelivered(message.conversation_id);
  }
  if (!conversationIsVisible) {
    notifyIncomingMessage();
  }
}

async function handleConversationDeleted(conversationId) {
  if (!conversationId || handledConversationDeletes.has(conversationId)) {
    return;
  }
  const conversationItem = Array.from(elements.conversationList.children)
    .find((item) => item.dataset.conversationId === conversationId);
  const wasActive = activeConversationId === conversationId;
  if (!wasActive && !conversationItem) {
    return;
  }
  handledConversationDeletes.add(conversationId);
  if (wasActive) {
    await closeRealtimeChannel();
    if (activeConversationId === conversationId) {
      activeConversationId = null;
      activeConversation = null;
      activeContact = null;
      activeEncryptionKey = null;
      messageById = new Map();
      messageStatusById = new Map();
      elements.messageList.replaceChildren();
      elements.activeChat.classList.add("is-hidden");
      elements.emptyChat.classList.remove("is-hidden");
      document.querySelector(".app-shell").classList.remove("chat-open");
    }
  }
  if (conversationItem) {
    conversationItem.remove();
  }
  elements.conversationCount.textContent = String(elements.conversationList.children.length);
  await loadConversations();
  showToast("A conversa e seu histórico foram apagados.");
}

async function deleteConversation(conversation, contact) {
  if (!window.confirm(`Apagar a conversa com ${contact.name}? Todas as mensagens e o histórico serão removidos para ambos.`)) {
    return;
  }
  const { data, error } = await supabaseClient
    .from("conversations")
    .delete()
    .eq("id", conversation.id)
    .select("id")
    .maybeSingle();
  if (error) {
    setNotice(elements.sidebarNotice, error.message || "Não foi possível apagar a conversa.", true);
    return;
  }
  if (!data) {
    setNotice(elements.sidebarNotice, "A conversa não existe ou não pode ser apagada.", true);
    return;
  }
  await handleConversationDeleted(conversation.id);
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
      (payload) => handleIncomingMessageRealtime(payload.new),
    )
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "messages" },
      (payload) => updateMessageStatus(payload.new),
    )
    .on(
      "postgres_changes",
      { event: "DELETE", schema: "public", table: "messages" },
      (payload) => handleMessageDeleted(payload.old),
    )
    .on(
      "postgres_changes",
      { event: "DELETE", schema: "public", table: "conversations" },
      (payload) => void handleConversationDeleted(payload.old.id),
    )
    .subscribe((status) => {
      if (messageEventsChannel !== channel) {
        return;
      }
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        setNotice(elements.sidebarNotice, "Falha ao conectar às notificações em tempo real.", true);
      }
    });
  messageEventsChannel = channel;
}

async function openConversation(conversation, contact) {
  refreshMessageExpiration();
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
  messageById = new Map();
  messageStatusById = new Map();
  elements.messageList.replaceChildren();
  elements.messageInput.value = "";
  elements.messageInput.disabled = true;
  elements.messageSubmit.disabled = true;
  elements.emojiToggle.disabled = true;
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
  elements.emojiToggle.disabled = !activeEncryptionKey;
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
    .select("id, conversation_id, sender_id, body, iv, created_at, delivered_at, read_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (conversationId !== activeConversationId) {
    return;
  }
  if (error) {
    setNotice(elements.sidebarNotice, error.message, true);
    return;
  }
  await Promise.all(data.map((message) => addEncryptedMessage(message, encryptionKey, conversationId)));
  if (isActiveConversationVisible(conversationId)) {
    await markMessagesRead(conversationId);
  } else {
    await markMessagesDelivered(conversationId);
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
    setNotice(elements.sidebarNotice, "A chave desta conversa não está disponível neste dispositivo.", true);
    return;
  }

  elements.messageSubmit.disabled = true;
  const conversationId = activeConversationId;
  let pendingMessageId = "";
  try {
    const encrypted = await encryptMessage(body, activeEncryptionKey, conversationId);
    pendingMessageId = `pending-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    if (conversationId === activeConversationId) {
      messageById.set(pendingMessageId, {
        id: pendingMessageId,
        conversation_id: conversationId,
        sender_id: currentUser.id,
        body: encrypted.body,
        iv: encrypted.iv,
        created_at: new Date().toISOString(),
        delivered_at: null,
        read_at: null,
        pending: true,
        plaintext: body,
      });
      renderMessages();
    }

    const { data, error } = await supabaseClient
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: currentUser.id,
        body: encrypted.body,
        iv: encrypted.iv,
      })
      .select("id, conversation_id, sender_id, body, iv, created_at, delivered_at, read_at")
      .single();

    if (error) {
      throw error;
    }
    if (conversationId === activeConversationId) {
      messageById.delete(pendingMessageId);
      const statusUpdate = messageStatusById.get(data.id);
      messageById.set(data.id, { ...data, ...statusUpdate, plaintext: body });
      renderMessages();
      elements.messageInput.value = "";
      updateCharacterCount();
      setNotice(elements.sidebarNotice, "");
    }
  } catch (error) {
    if (pendingMessageId && conversationId === activeConversationId) {
      messageById.delete(pendingMessageId);
      renderMessages();
    }
    setNotice(elements.sidebarNotice, error.message || "Não foi possível enviar a mensagem.", true);
  } finally {
    if (conversationId === activeConversationId) {
      elements.messageInput.disabled = !activeEncryptionKey;
      elements.messageSubmit.disabled = !activeEncryptionKey;
    }
  }
}

function updateCharacterCount() {
  const count = Array.from(elements.messageInput.value).length;
  elements.characterCount.textContent = `${count} / ${MAX_MESSAGE_LENGTH}`;
  elements.characterCount.classList.toggle("is-near-limit", count >= 900);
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
    .select("id, name, public_id, public_key, avatar_id")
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

function openProfile() {
  setNotice(elements.profileNotice, "");
  if (currentProfile) {
    setProfilePresentation(currentProfile);
  }
  elements.profileModal.classList.remove("is-hidden");
  elements.profileModal.classList.add("is-profile-fullscreen");
  document.body.classList.add("profile-open");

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

async function handleSignOut() {
  const presenceStopError = await stopPresence();
  const { error } = await supabaseClient.auth.signOut();
  if (error) {
    startPresence();
    setNotice(elements.profileNotice, error.message, true);
    return;
  }
  await closeRealtimeChannel();
  const messageEventsStopError = await closeMessageEventsChannel();
  currentUser = null;
  currentProfile = null;
  currentKeyPair = null;
  activeConversationId = null;
  activeConversation = null;
  activeContact = null;
  activeEncryptionKey = null;
  messageById = new Map();
  messageStatusById = new Map();
  keyRecoveryWarning = "";
  keyRecoveryWarningIsError = false;
  presenceNotice = "";
  onlineUserIds.clear();
  pendingNotificationCount = 0;
  handledConversationDeletes.clear();
  refreshPresenceIndicators();
  elements.chatKeyFingerprint.textContent = "Chave indisponível";
  elements.messageInput.disabled = false;
  elements.messageSubmit.disabled = false;
  elements.emojiToggle.disabled = false;
  setEmojiPickerOpen(false);
  elements.appToast.classList.remove("is-visible");
  elements.conversationList.replaceChildren();
  elements.messageList.replaceChildren();
  elements.conversationCount.textContent = "0";
  elements.authForm.reset();
  setAuthMode("login");
  showAuthentication();
  const cleanupErrors = [presenceStopError, messageEventsStopError].filter(Boolean);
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
  elements.profileClose.addEventListener("click", closeProfile);
  elements.profileModal.addEventListener("click", (event) => {
    if (event.target === elements.profileModal) {
      closeProfile();
    }
  });
  elements.profileForm.addEventListener("submit", (event) => void handleProfileSave(event));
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
    setEmojiPickerOpen(false);
    document.querySelector(".app-shell").classList.remove("chat-open");
  });
  window.addEventListener("pagehide", () => {
    void stopPresence();
    void closeMessageEventsChannel();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      refreshMessageExpiration();
      if (pendingNotificationCount > 0) {
        const count = pendingNotificationCount;
        pendingNotificationCount = 0;
        showToast(count === 1 ? "Você recebeu uma nova mensagem." : `Você recebeu ${count} novas mensagens.`);
      }
      if (activeConversationId && isActiveConversationVisible(activeConversationId)) {
        void markMessagesRead(activeConversationId);
      }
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
