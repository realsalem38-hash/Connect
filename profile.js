import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  doc, getDoc, updateDoc, collection, query, where, getDocs
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

let user;

onAuthStateChanged(auth, async (u) => {
  if (!u) { window.location.href = "index.html"; return; }
  user = u;
  const snap = await getDoc(doc(db, "users", u.uid));
  const data = snap.data();
  document.getElementById("edit-name").value = data.name || "";
  document.getElementById("edit-bio").value = data.bio || "";

  const q = query(collection(db, "posts"), where("uid", "==", u.uid));
  const postsSnap = await getDocs(q);
  document.getElementById("my-posts-count").textContent =
    `📷 ${postsSnap.size} publicações`;
});

document.getElementById("btn-logout").onclick = () => signOut(auth);

document.getElementById("btn-save").onclick = async () => {
  await updateDoc(doc(db, "users", user.uid), {
    name: document.getElementById("edit-name").value,
    bio: document.getElementById("edit-bio").value
  });
  alert("Perfil atualizado!");
};
