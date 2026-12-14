// Importações do Firebase (versão modular v10+)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// Sua configuração do Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDK5ifxgdAtzb0NyzzhOtQDzYQZJcpbYFs",
  authDomain: "console-2ddcd.firebaseapp.com",
  projectId: "console-2ddcd",
  storageBucket: "console-2ddcd.firebasestorage.app",
  messagingSenderId: "883838797799",
  appId: "1:883838797799:web:e8c10d683e9f7a15cb1f42"
};

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);

// Exporta os serviços que o Connect vai usar
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
