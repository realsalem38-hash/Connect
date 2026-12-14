// --- LÓGICA DE EXCLUIR CONTA (ATUALIZADA) ---
document.getElementById("btn-delete-account").onclick = async () => {
  const confirmar = confirm("Tem certeza absoluta que deseja excluir sua conta? Todos os seus posts serão apagados. Essa ação não pode ser desfeita.");
  if (!confirmar) return;

  const btnDelete = document.getElementById("btn-delete-account");
  btnDelete.textContent = "Excluindo...";
  btnDelete.disabled = true;

  try {
    // Guarda a referência do usuário atual
    const userToDelete = auth.currentUser;

    // 1. Apagar os posts
    const q = query(collection(db, "posts"), where("uid", "==", userToDelete.uid));
    const postsSnap = await getDocs(q);
    const deletePromises = postsSnap.docs.map(postDoc => deleteDoc(doc(db, "posts", postDoc.id)));
    await Promise.all(deletePromises);

    // 2. Apagar o perfil no banco (Firestore)
    await deleteDoc(doc(db, "users", userToDelete.uid));

    // 3. A SOLUÇÃO NINJA: Deslogar primeiro para forçar o Firebase a limpar a sessão
    await signOut(auth);

    // 4. Apagar a conta do Auth usando a referência que guardamos
    await deleteUser(userToDelete);

    alert("Sua conta foi excluída com sucesso.");
    window.location.href = "index.html";
    
  } catch (error) {
    if (error.code === 'auth/requires-recent-login') {
      alert("Por segurança, faça login novamente antes de excluir a conta.");
      signOut(auth);
    } else {
      alert("Erro ao excluir conta: " + error.message);
      // Se der erro, volta o botão pro normal para não travar a tela
      btnDelete.textContent = "Excluir Minha Conta";
      btnDelete.disabled = false;
    }
  }
};
