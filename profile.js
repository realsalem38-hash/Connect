import { auth, db, IMGBB_API_KEY } from "./firebase-config.js";
import { onAuthStateChanged, signOut, deleteUser }
  from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs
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

document.getElementById("btn-save").onclick = async () => {
  const btnSave = document.getElementById("btn-save");
  const file = document.getElementById("profile-pic-input").files[0];
  const name = document.getElementById("edit-name").value;
  const bio = document.getElementById("edit-bio").value;

  if (!name) return alert("O nome não pode ficar vazio!");

  try {
    btnSave.textContent = "Salvando...";
    btnSave.disabled = true;

    let novaFotoURL = currentPhotoURL;
    if (file) {
      novaFotoURL = await uploadToImgBB(file);
    }

    const userRef = doc(db, "users", user.uid);
    const docSnap = await getDoc(userRef);

    if (!docSnap.exists()) {
      await setDoc(userRef, {
        name: name,
        bio: bio,
        photoURL: novaFotoURL,
        email: user.email,
        createdAt: new Date()
      });
    } else {
      await updateDoc(userRef, {
        name: name,
        bio: bio,
        photoURL: novaFotoURL
      });
    }
    
    currentPhotoURL = novaFotoURL;
    alert("Perfil atualizado com sucesso!");
    
  } catch (error) {
    alert("Erro ao salvar perfil: " + error.message);
  } finally {
    btnSave.textContent = "Salvar Alterações";
    btnSave.disabled = false;
  }
};

// --- LÓGICA DE EXCLUIR CONTA (SOLUÇÃO NINJA) ---
document.getElementById("btn-delete-account").onclick = async () => {
  const confirmar = confirm("Tem certeza absoluta que deseja excluir sua conta? Todos os seus posts serão apagados. Essa ação não pode ser desfeita.");
  if (!confirmar) return;

  const btnDelete = document.getElementById("btn-delete-account");
  btnDelete.textContent = "Excluindo...";
  btnDelete.disabled = true;

  try {
    const userToDelete = auth.currentUser;

    // 1. Apagar os posts do usuário
    const q = query(collection(db, "posts"), where("uid", "==", userToDelete.uid));
    const postsSnap = await getDocs(q);
    const deletePromises = postsSnap.docs.map(postDoc => deleteDoc(doc(db, "posts", postDoc.id)));
    await Promise.all(deletePromises);

    // 2. Apagar o documento do usuário no Firestore
    await deleteDoc(doc(db, "users", userToDelete.uid));

    // 3. Deslogar primeiro para forçar a limpeza da sessão
    await signOut(auth);

    // 4. Apagar a conta do Auth
    await deleteUser(userToDelete);

    alert("Sua conta foi excluída com sucesso.");
    window.location.href = "index.html";
    
  } catch (error) {
    if (error.code === 'auth/requires-recent-login') {
      alert("Por segurança, faça login novamente antes de excluir a conta.");
      signOut(auth);
    } else {
      alert("Erro ao excluir conta: " + error.message);
      btnDelete.textContent = "Excluir Minha Conta";
      btnDelete.disabled = false;
    }
  }
};
