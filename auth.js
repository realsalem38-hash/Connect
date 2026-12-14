import { auth, db } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const msg = document.getElementById("auth-msg");

onAuthStateChanged(auth, async (user) => {
  if (user) {
    // Garante que o documento existe antes de ir para o feed
    const userRef = doc(db, "users", user.uid);
    const docSnap = await getDoc(userRef);
    
    if (!docSnap.exists()) {
      await setDoc(userRef, {
        name: user.email.split('@')[0], // Usa a parte antes do @ como nome
        email: user.email,
        photoURL: "",
        bio: "",
        createdAt: new Date()
      });
    }
    window.location.href = "feed.html";
  }
});

document.getElementById("show-register").onclick = (e) => {
  e.preventDefault();
  document.getElementById("login-form").style.display = "none";
  document.getElementById("register-form").style.display = "block";
};
document.getElementById("show-login").onclick = (e) => {
  e.preventDefault();
  document.getElementById("register-form").style.display = "none";
  document.getElementById("login-form").style.display = "block";
};

document.getElementById("btn-login").onclick = async () => {
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    msg.textContent = "Erro: " + err.message;
  }
};

document.getElementById("btn-register").onclick = async () => {
  const name = document.getElementById("reg-name").value;
  const email = document.getElementById("reg-email").value;
  const password = document.getElementById("reg-password").value;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    // Salva o documento do usuário
    await setDoc(doc(db, "users", cred.user.uid), {
      name: name,
      email: email,
      photoURL: "",
      bio: "",
      createdAt: new Date()
    });
  } catch (err) {
    msg.textContent = "Erro: " + err.message;
  }
};
