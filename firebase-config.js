import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDK5ifxgdAtzb0NyzzhOtQDzYQZJcpbYFs",
  authDomain: "console-2ddcd.firebaseapp.com",
  projectId: "console-2ddcd",
  storageBucket: "console-2ddcd.firebasestorage.app",
  messagingSenderId: "883838797799",
  appId: "1:883838797799:web:e8c10d683e9f7a15cb1f42"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

// ⚠️ SUA CHAVE DO IMGBB AQUI:
export const IMGBB_API_KEY = "e6ba793d570213b4cd64cfe36c90cb03"; 
