import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  collection, query, orderBy, onSnapshot, doc, getDoc, updateDoc, 
  arrayUnion, arrayRemove, addDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

let currentUser = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = "index.html"; return; }
  currentUser = user;
  
  const userDoc = await getDoc(doc(db, "users", currentUser.uid));
  if (userDoc.exists()) {
    const data = userDoc.data();
    document.getElementById("feed-user-name").textContent = data.name || "Usuário";
    document.getElementById("feed-user-pic").src = data.photoURL || "https://via.placeholder.com/40";
  }

  loadPosts();
});

document.getElementById("btn-logout").onclick = () => signOut(auth);

// Função para formatar a data (Ex: "há 5 min", "há 2 horas")
function timeAgo(timestamp) {
  if (!timestamp) return "agora";
  const date = timestamp.toDate();
  const agora = new Date();
  const diff = Math.floor((agora - date) / 1000);

  if (diff < 60) return "agora mesmo";
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `há ${Math.floor(diff / 3600)}h`;
  return date.toLocaleDateString('pt-BR');
}

function loadPosts() {
  const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
  onSnapshot(q, (snapshot) => {
    const container = document.getElementById("posts-container");
    container.innerHTML = "";
    
    snapshot.forEach((docSnap) => {
      const post = docSnap.data();
      const id = docSnap.id;
      const liked = post.likes?.includes(currentUser.uid);
      const postUserPhoto = post.userPhoto || "https://via.placeholder.com/40";
      const dataFormatada = timeAgo(post.createdAt);

      const div = document.createElement("div");
      div.className = "post";
      div.innerHTML = `
        <div class="post-header">
          <img src="${postUserPhoto}">
          <strong>@${post.userName}</strong>
        </div>
        <img src="${post.imageUrl}" alt="post">
        <div class="post-body">
          <div class="post-actions">
            <button class="btn-action btn-like" data-id="${id}">
              ${liked ? "❤️" : "🤍"} <span>${post.likes?.length || 0}</span>
            </button>
            <button class="btn-action btn-comment-toggle">💬 Comentar</button>
          </div>
          <p><strong>@${post.userName}</strong> ${post.caption}</p>
          <span class="post-date">${dataFormatada}</span>
          
          <!-- Área de Comentários (escondida por padrão) -->
          <div class="comments-section" id="comments-${id}">
            <div class="comments-list" id="list-${id}"></div>
            <div class="comment-input-area">
              <input type="text" id="input-${id}" placeholder="Escreva um comentário...">
              <button class="btn-send-comment" data-id="${id}">Enviar</button>
            </div>
          </div>
        </div>
      `;
      container.appendChild(div);
    });

    configurarBotoes();
    carregarComentarios(); // Carrega os comentários de cada post
  });
}

function configurarBotoes() {
  // Configurar curtidas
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

  // Abrir/Fechar aba de comentários
  document.querySelectorAll(".btn-comment-toggle").forEach((btn) => {
    btn.onclick = () => {
      const postDiv = btn.closest(".post-body");
      const commentsSection = postDiv.querySelector(".comments-section");
      commentsSection.classList.toggle("active");
    };
  });

  // Enviar comentário
  document.querySelectorAll(".btn-send-comment").forEach((btn) => {
    btn.onclick = async () => {
      const postId = btn.dataset.id;
      const input = document.getElementById(`input-${postId}`);
      const texto = input.value.trim();

      if (!texto) return;

      try {
        // Salva o comentário na subcoleção do post
        await addDoc(collection(db, "posts", postId, "comments"), {
          uid: currentUser.uid,
          userName: document.getElementById("feed-user-name").textContent,
          text: texto,
          createdAt: serverTimestamp()
        });
        input.value = "";
      } catch (error) {
        alert("Erro ao comentar: " + error.message);
      }
    };
  });
}

function carregarComentarios() {
  const posts = document.querySelectorAll(".post");
  posts.forEach((postDiv) => {
    const btnLike = postDiv.querySelector(".btn-like");
    if (!btnLike) return;
    const postId = btnLike.dataset.id;
    const listContainer = document.getElementById(`list-${postId}`);
    
    const q = query(collection(db, "posts", postId, "comments"), orderBy("createdAt", "asc"));
    onSnapshot(q, (snapshot) => {
      listContainer.innerHTML = "";
      snapshot.forEach((docSnap) => {
        const comment = docSnap.data();
        const p = document.createElement("p");
        p.className = "comment";
        p.innerHTML = `<strong>@${comment.userName}</strong> ${comment.text}`;
        listContainer.appendChild(p);
      });
    });
  });
}
