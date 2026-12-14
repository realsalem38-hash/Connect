import { auth, db } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const msg = document.getElementById("auth-msg");

// Configuração do Link Mágico
const actionCodeSettings = {
  url: window.location.origin + '/index.html', // Para onde ele volta após clicar
  handleCodeInApp: true,
};

// Verifica se o usuário está logado
onAuthStateChanged(auth, (user) => {
  if (user) {
    window.location.href = "feed.html";
  } else {
    // Verifica se a URL tem o link mágico (quando o usuário clica no email)
    if (isSignInWithEmailLink(auth, window.location.href)) {
      let email = window.localStorage.getItem('emailForSignIn');
      if (!email) {
        email = window.prompt('Por favor, confirme seu email para completar o login:');
      }
      
      signInWithEmailLink(auth, email, window.location.href)
        .then(async (result) => {
          window.localStorage.removeItem('emailForSignIn');
          // Se for um novo usuário via link, cria o documento no banco
          const userDoc = await getDoc(doc(db, "users", result.user.uid));
          if (!userDoc.exists()) {
            await setDoc(doc(db, "users", result.user.uid), {
              name: email.split('@')[0], // Usa a parte antes do @ como nome
              email: email,
              photoURL: "",
              bio: "",
              createdAt: new Date()
            });
          }
          window.location.href = "feed.html";
        })
        .catch((error) => {
          msg.textContent = "Erro no Link Mágico: " + error.message;
        });
    }
  }
});

// Alternar telas
document.getElementById("show-register").onclick = (e) => {
  e.preventDefault();
  document.getElementById("login-form").style.display = "none";
  document.getElementById("magic-form").style.display = "none";
  document.getElementById("register-form").style.display = "block";
};
document.getElementById("show-login").onclick = (e) => {
  e.preventDefault();
  document.getElementById("register-form").style.display = "none";
  document.getElementById("login-form").style.display = "block";
};
document.getElementById("show-magic-link").onclick = (e) => {
  e.preventDefault();
  document.getElementById("login-form").style.display = "none";
  document.getElementById("magic-form").style.display = "block";
};
document.getElementById("show-login-password").onclick = (e) => {
  e.preventDefault();
  document.getElementById("magic-form").style.display = "none";
  document.getElementById("login-form").style.display = "block";
};

// Login com senha
document.getElementById("btn-login").onclick = async () => {
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    msg.textContent = "Erro: " + err.message;
  }
};

// Enviar Link Mágico
document.getElementById("btn-magic").onclick = async () => {
  const email = document.getElementById("magic-email").value;
  if (!email) return msg.textContent = "Digite um email válido.";
  
  try {
    await sendSignInLinkToEmail(auth, email, actionCodeSettings);
    window.localStorage.setItem('emailForSignIn', email);
    msg.style.color = "green";
    msg.textContent = "Link enviado! Verifique seu email (cheque a caixa de spam também).";
  } catch (err) {
    msg.style.color = "red";
    msg.textContent = "Erro ao enviar: " + err.message;
  }
};

// Cadastro com senha
document.getElementById("btn-register").onclick = async () => {
  const name = document.getElementById("reg-name").value;
  const email = document.getElementById("reg-email").value;
  const password = document.getElementById("reg-password").value;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, "users", cred.user.uid), {
      name,
      email,
      photoURL: "",
      bio: "",
      createdAt: new Date()
    });
  } catch (err) {
    msg.textContent = "Erro: " + err.message;
  }
};
