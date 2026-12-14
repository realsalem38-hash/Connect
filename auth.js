import { auth, db } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const msg = document.getElementById("auth-msg");

// Se já estiver logado, vai direto pro feed
onAuthStateChanged(auth, (user) => {
  if (user) window.location.href = "feed.html";
});

// Alternar entre Login e Cadastro
document.getElementById("show-register").onclick = (e) => {
  e.preventDefault();
  document.getElementById("login-form").style.display = "none";
  document.getElementById("register-form").style.display = "block";
  msg.textContent = "";
};
document.getElementById("show-login").onclick = (e) => {
  e.preventDefault();
  document.getElementById("register-form").style.display = "none";
  document.getElementById("login-form").style.display = "block";
  msg.textContent = "";
};

// --- LOGIN ---
document.getElementById("btn-login").onclick = async () => {
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;
  const btn = document.getElementById("btn-login");

  if (!email || !password) {
    msg.style.color = "red";
    msg.textContent = "Preencha todos os campos.";
    return;
  }

  try {
    btn.textContent = "Entrando...";
    btn.disabled = true;
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    msg.style.color = "red";
    msg.textContent = "Erro: Email ou senha incorretos.";
    btn.textContent = "Entrar";
    btn.disabled = false;
  }
};

// --- CADASTRO ---
document.getElementById("btn-register").onclick = async () => {
  const name = document.getElementById("reg-name").value;
  const email = document.getElementById("reg-email").value;
  const password = document.getElementById("reg-password").value;
  const btn = document.getElementById("btn-register");
  
  if (!name || !email || !password) {
    msg.style.color = "red";
    msg.textContent = "Por favor, preencha todos os campos.";
    return;
  }

  try {
    btn.textContent = "Criando conta...";
    btn.disabled = true;
    msg.textContent = "";

    const cred = await createUserWithEmailAndPassword(auth, email, password);
    
    await setDoc(doc(db, "users", cred.user.uid), {
      name: name,
      email: email,
      photoURL: "",
      bio: "",
      createdAt: new Date()
    });

    // O redirecionamento é automático pelo onAuthStateChanged lá em cima
    
  } catch (err) {
    btn.textContent = "Criar conta";
    btn.disabled = false;
    
    msg.style.color = "red";
    if (err.code === "auth/email-already-in-use") {
      msg.textContent = "Este email já está em uso.";
    } else if (err.code === "auth/weak-password") {
      msg.textContent = "A senha deve ter pelo menos 6 caracteres.";
    } else {
      msg.textContent = "Erro: " + err.message;
    }
  }
};
