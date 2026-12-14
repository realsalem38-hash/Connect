import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  collection, query, orderBy, onSnapshot,
  doc, getDoc, updateDoc, arrayUnion, arrayRemove
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

let currentUser = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = "index.html"; return; }
  currentUser = user;
  
  const userDoc = await getDoc(doc(db, "users", currentUser.uid));
  if (userDoc.exists()) {
    const data = userDoc.data();
    document.getElementById("feed-user-name").textContent = data.name || "usuario";
    document.getElementById("feed-user-pic").src = data.photoURL || "https://via.placeholder.com/40";
  }

  loadPosts();
});

document.getElementById("btn-logout").onclick = () => signOut(auth);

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

      const div = document.createElement("div");
      div.className = "post";
      div.innerHTML = `
        <div class="post-header">
          <img src="${postUserPhoto}">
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
