import { auth, db, IMGBB_API_KEY } from "./firebase-config.js";
import { onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  collection, addDoc, doc, getDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

let currentUser = null;
let currentUserName = "usuario";
let currentUserPhoto = "https://via.placeholder.com/40";

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = "index.html"; return; }
  currentUser = user;
  
  const userDoc = await getDoc(doc(db, "users", currentUser.uid));
  if (userDoc.exists()) {
    const data = userDoc.data();
    currentUserName = data.name || "usuario";
    currentUserPhoto = data.photoURL || "https://via.placeholder.com/40";
  }
});

async function uploadToImgBB(file) {
  const formData = new FormData();
  formData.append("image", file);
  const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
    method: "POST",
    body: formData
  });
  const data = await response.json();
  if (data.success) return data.data.url; 
  throw new Error("Falha no upload da imagem");
}

document.getElementById("btn-post").onclick = async () => {
  const file = document.getElementById("post-image").files[0];
  const caption = document.getElementById("post-caption").value;
  const btnPost = document.getElementById("btn-post");

  if (!file) return alert("Escolha uma imagem para publicar no Connect 📸");

  try {
    btnPost.textContent = "Publicando...";
    btnPost.disabled = true;

    const imageUrl = await uploadToImgBB(file);

    await addDoc(collection(db, "posts"), {
      uid: currentUser.uid,
      userName: currentUserName,
      userPhoto: currentUserPhoto,
      imageUrl: imageUrl,
      caption: caption,
      likes: [],
      createdAt: serverTimestamp()
    });

    // Redireciona para o feed após postar
    window.location.href = "feed.html";
    
  } catch (error) {
    alert("Erro ao publicar: " + error.message);
    btnPost.textContent = "Publicar";
    btnPost.disabled = false;
  }
};
