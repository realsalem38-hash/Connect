import { auth, db, IMGBB_API_KEY } from "./firebase-config.js";
import { onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  collection, addDoc, query, orderBy, onSnapshot,
  doc, getDoc, updateDoc, arrayUnion, arrayRemove, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

let currentUser = null;
let currentUserName = "usuario";
let currentUserPhoto = "https://via.placeholder.com/40";

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = "index.html"; return; }
  currentUser = user;
  
  // Pega as informações atualizadas do usuário logado
  const userDoc = await getDoc(doc(db, "users", currentUser.uid));
  if (userDoc.exists()) {
    const data = userDoc.data();
    currentUserName = data.name || "usuario";
    currentUserPhoto = data.photoURL || "https://via.placeholder.com/40";
    
    // Atualiza a interface do Feed
    document.getElementById("feed-user-name").textContent = currentUserName;
    document.getElementById("feed-user-pic").src = currentUserPhoto;
  }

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
      userPhoto: currentUserPhoto, // Salvamos a foto junto com o post!
      imageUrl: imageUrl,
      caption: caption,
      likes: [],
      createdAt: serverTimestamp()
    });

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
      
      // Se o post for antigo e não tiver foto salva, usa o padrão
      const postUserPhoto = post.userPhoto || "https://via.placeholder.com/40";

      const div = document.createElement("div");
      div.className = "post";
      div.innerHTML = `
        <div class="post-header" style="display: flex; align-items: center; gap: 8px;">
          <img src="${postUserPhoto}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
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
