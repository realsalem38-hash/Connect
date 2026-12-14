import { auth, db, IMGBB_API_KEY } from "./firebase-config.js";
import { onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  collection, addDoc, query, orderBy, onSnapshot,
  doc, getDoc, updateDoc, arrayUnion, arrayRemove, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

let currentUser = null;

onAuthStateChanged(auth, (user) => {
  if (!user) { window.location.href = "index.html"; return; }
  currentUser = user;
  loadPosts();
});

document.getElementById("btn-logout").onclick = () => signOut(auth);

async function uploadToImgBB(file) {
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
    method: "POST",
    body: formData
  });

  const data = await response.json();
  if (data.success) {
    return data.data.url; 
  } else {
    throw new Error("Falha no upload da imagem");
  }
}

document.getElementById("btn-post").onclick = async () => {
  const file = document.getElementById("post-image").files[0];
  const caption = document.getElementById("post-caption").value;
  const btnPost = document.getElementById("btn-post");

  if (!file) return alert("Escolha uma imagem para publicar no Connect 📸");

  try {
    btnPost.textContent = "Publicando...";
    btnPost.disabled = true;

    // Pega o nome do usuário (com proteção caso o documento não exista)
    const userDoc = await getDoc(doc(db, "users", currentUser.uid));
    let userName = "usuario"; 
    
    if (userDoc.exists()) {
      userName = userDoc.data().name || "usuario";
    }

    // Faz o upload da imagem para o ImgBB
    const imageUrl = await uploadToImgBB(file);

    // Salva o post no Firestore
    await addDoc(collection(db, "posts"), {
      uid: currentUser.uid,
      userName: userName,
      imageUrl: imageUrl,
      caption: caption,
      likes: [],
      createdAt: serverTimestamp()
    });

    // Limpa os campos após publicar
    document.getElementById("post-image").value = "";
    document.getElementById("post-caption").value = "";
    
  } catch (error) {
    alert("Erro ao publicar: " + error.message);
  } finally {
    btnPost.textContent = "Publicar";
    btnPost.disabled = false;
  }
};

function loadPosts() {
  const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
  onSnapshot(q, (snapshot) => {
    const container = document.getElementById("posts-container");
    container.innerHTML = "";
    
    snapshot.forEach((docSnap) => {
      const post = docSnap.data();
      const id = docSnap.id;
      const liked = post.likes?.includes(currentUser.uid);

      const div = document.createElement("div");
      div.className = "post";
      div.innerHTML = `
        <div class="post-header">
          <strong>@${post.userName}</strong>
        </div>
        <img src="${post.imageUrl}" alt="post">
        <div class="post-body">
          <button class="btn-like" data-id="${id}">
            ${liked ? "❤️" : "🤍"} ${post.likes?.length || 0}
          </button>
          <p><strong>@${post.userName}</strong> ${post.caption}</p>
        </div>
      `;
      container.appendChild(div);
    });

    // Configura os botões de curtida
    document.querySelectorAll(".btn-like").forEach((btn) => {
      btn.onclick = async () => {
        const postId = btn.dataset.id;
        const postRef = doc(db, "posts", postId);
        const postSnap = await getDoc(postRef);
        
        if (postSnap.exists()) {
          const likes = postSnap.data().likes || [];
          if (likes.includes(currentUser.uid)) {
            await updateDoc(postRef, { likes: arrayRemove(currentUser.uid) });
          } else {
            await updateDoc(postRef, { likes: arrayUnion(currentUser.uid) });
          }
        }
      };
    });
  });
}
