import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";

// 1) Replace this object with your Firebase Web App config.
// Firebase Console → Project Settings → General → Your apps → Web app → SDK setup and configuration.
const firebaseConfig = {
  apiKey: "AIzaSyDfX2PUVRp893_K947xcbl_1LuBM3y9ERI",
  authDomain: "real-estate-910b2.firebaseapp.com",
  projectId: "real-estate-910b2",
  storageBucket: "real-estate-910b2.firebasestorage.app",
  messagingSenderId: "799623362978",
  appId: "1:799623362978:web:54a5d035cad82f84a61afb",
  measurementId: "G-J67101VRMC"
};


const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const aiButton = document.getElementById("aiButton");
const aiChatWindow = document.getElementById("aiChatWindow");
const aiCloseButton = document.getElementById("aiCloseButton");
const aiMessages = document.getElementById("aiMessages");
const aiChatForm = document.getElementById("aiChatForm");
const aiPromptInput = document.getElementById("aiPromptInput");
const aiSendButton = document.getElementById("aiSendButton");

const userId = getOrCreateLocalId("realtor_ai_user_id", "web_user");
const chatId = getOrCreateLocalId("realtor_ai_chat_id", "web_chat");
let unsubscribeMessages = null;

aiButton.addEventListener("click", async () => {
  aiChatWindow.classList.add("open");
  await ensureChatDocument();
  startMessageListener();
  aiPromptInput.focus();
});

aiCloseButton.addEventListener("click", () => {
  aiChatWindow.classList.remove("open");
});

aiChatForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const prompt = aiPromptInput.value.trim();
  if (!prompt) return;

  aiPromptInput.value = "";
  resizeTextarea();
  aiSendButton.disabled = true;

  try {
    await sendPrompt(prompt);
  } catch (error) {
    console.error(error);
    addLocalMessage("assistant", `Error: ${error.message}`);
  } finally {
    aiSendButton.disabled = false;
    aiPromptInput.focus();
  }
});

aiPromptInput.addEventListener("input", resizeTextarea);

async function ensureChatDocument() {
  const chatRef = doc(db, "chats", chatId);
  await setDoc(chatRef, {
    userId,
    title: "Website Chat",
    source: "website",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  }, { merge: true });
}

function startMessageListener() {
  if (unsubscribeMessages) return;

  const messagesRef = collection(db, "chats", chatId, "messages");
  const q = query(messagesRef, orderBy("timestamp", "asc"));

  unsubscribeMessages = onSnapshot(q, (snapshot) => {
    const messages = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      messages.push({
        id: docSnap.id,
        role: data.role || "assistant",
        text: data.text || ""
      });
    });

    renderMessages(messages);
  }, (error) => {
    console.error(error);
    addLocalMessage("assistant", `Firestore listener error: ${error.message}`);
  });
}

async function sendPrompt(prompt) {
  await ensureChatDocument();

  const chatRef = doc(db, "chats", chatId);
  const messagesRef = collection(db, "chats", chatId, "messages");
  const jobsRef = collection(db, "jobs");

  const userMessageRef = doc(messagesRef);
  const assistantMessageRef = doc(messagesRef);

  await setDoc(userMessageRef, {
    role: "user",
    text: prompt,
    timestamp: serverTimestamp()
  });

  await setDoc(assistantMessageRef, {
    role: "assistant",
    text: "Thinking...",
    timestamp: serverTimestamp()
  });

  await addDoc(jobsRef, {
    userId,
    chatId,
    userMessageId: userMessageRef.id,
    assistantMessageId: assistantMessageRef.id,
    prompt,
    answer: "",
    status: "pending",
    source: "website",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  await updateDoc(chatRef, {
    title: prompt.length > 30 ? `${prompt.slice(0, 30)}...` : prompt,
    updatedAt: serverTimestamp()
  });
}

function renderMessages(messages) {
  aiMessages.innerHTML = "";

  if (messages.length === 0) {
    addLocalMessage("assistant", "Hi! I can help you search for homes, compare neighborhoods, estimate budgets, or answer real estate questions.");
    return;
  }

  messages.forEach((message) => {
    addLocalMessage(message.role, message.text);
  });

  aiMessages.scrollTop = aiMessages.scrollHeight;
}

function addLocalMessage(role, text) {
  const bubble = document.createElement("div");
  bubble.className = `ai-message ${role === "user" ? "user" : "assistant"}`;
  bubble.textContent = text;
  aiMessages.appendChild(bubble);
  aiMessages.scrollTop = aiMessages.scrollHeight;
}

function getOrCreateLocalId(key, prefix) {
  let value = localStorage.getItem(key);
  if (!value) {
    value = `${prefix}_${crypto.randomUUID()}`;
    localStorage.setItem(key, value);
  }
  return value;
}

function resizeTextarea() {
  aiPromptInput.style.height = "auto";
  aiPromptInput.style.height = `${Math.min(aiPromptInput.scrollHeight, 120)}px`;
}
