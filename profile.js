import { auth, db, IMGBB_API_KEY } from "./firebase-config.js";
import { onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  doc, getDoc, updateDoc, collection, query, where, getDocs
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

let user;
let currentPhotoURL = "";

onAuthStateChanged(auth, async (u) => {
  if (!u) { window.location.href = "index.html"; return; }
  user = u;
  const snap = await getDoc(doc(db, "users", u.uid));
  
  if (snap.exists()) {
    const data = snap.data();
    document.getElementById("edit-name").value = data.name || "";
    document.getElementById("edit-bio").value = data.bio || "";
    
    // Se já tiver foto, mostra
    if (data.photoURL) {
      currentPhotoURL = data.photoURL;
      document.getElementById("profile-pic-preview").src = data.photoURL;
    }
  }

  const q = query(collection(db, "posts"), where("uid", "==", u.uid));
  const postsSnap = await getDocs(q);
  document.getElementById("my-posts-count").textContent =
    `📷 ${postsSnap.size} publicações`;
});

document.getElementById("btn-logout").onclick = () => signOut(auth);

// Upload da foto para o ImgBB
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

// Preview quando escolhe a foto
document.getElementById("profile-pic-input").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (evento) => {
      document.getElementById("profile-pic-preview").src = evento.target.result;
    };
    reader.readAsDataURL(file);
  }
});

// Salvar alterações
document.getElementById("btn-save").onclick = async () => {
  const btnSave = document.getElementById("btn-save");
  const file = document.getElementById("profile-pic-input").files[0];
  const name = document.getElementById("edit-name").value;
  const bio = document.getElementById("edit-bio").value;

  try {
    btnSave.textContent = "Salvando...";
    btnSave.disabled = true;

    let novaFotoURL = currentPhotoURL;

    // Se escolheu uma foto nova, faz o upload
    if (file) {
      novaFotoURL = await uploadToImgBB(file);
    }

    // Atualiza no banco de dados
    await updateDoc(doc(db, "users", user.uid), {
      name: name,
      bio: bio,
      photoURL: novaFotoURL
    });
    
    currentPhotoURL = novaFotoURL;
    alert("Perfil atualizado com sucesso!");
    
  } catch (error) {
    alert("Erro ao salvar perfil: " + error.message);
  } finally {
    btnSave.textContent = "Salvar";
    btnSave.disabled = false;
  }
};
