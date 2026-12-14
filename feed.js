import { auth, db, storage } from "./firebase-config.js";
import { onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  collection, addDoc, query, orderBy, onSnapshot,
  doc, getDoc, updateDoc, arrayUnion, arrayRemove, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL }
  from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

let currentUser = null;

onAuthStateChanged(auth, (user) => {
  if (!user) { window.location.href = "index.html"; return; }
  currentUser = user;
  loadPosts();
});

document.getElementById("btn-logout").onclick = () => signOut(auth);

document.getElementById("btn-post").onclick = async () => {
  const file = document.getElementById("post-image").files[0];
  const caption = document.getElementById("post-caption").value;
  if (!file) return alert("Escolha uma imagem para publicar no Connect 📸");

  const userDoc = await getDoc(doc(db, "users", currentUser.uid));
  const userName = userDoc.data().name;

  const imgRef = ref(storage, `posts/${currentUser.uid}/${Date.now()}`);
  await uploadBytes(imgRef, file);
  const imageUrl = await getDownloadURL(imgRef);

  await addDoc(collection(db, "posts"), {
    uid: currentUser.uid,
    userName,
    imageUrl,
    caption,
    likes: [],
    createdAt: serverTimestamp()
  });

  document.getElementById("post-image").value = "";
  document.getElementById("post-caption").value = "";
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

    document.querySelectorAll(".btn-like").forEach((btn) => {
      btn.onclick = async () => {
        const postId = btn.dataset.id;
        const postRef = doc(db, "posts", postId);
        const postSnap = await getDoc(postRef);
        const likes = postSnap.data().likes || [];
        if (likes.includes(currentUser.uid)) {
          await updateDoc(postRef, { likes: arrayRemove(currentUser.uid) });
        } else {
          await updateDoc(postRef, { likes: arrayUnion(currentUser.uid) });
        }
      };
    });
  });
}
