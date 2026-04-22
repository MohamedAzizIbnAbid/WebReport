// Importation des dépendances nécessaires
const bcrypt = require('bcrypt'); // Bibliothèque pour le hachage des mots de passe
const Compte = require('../models/compteModel'); // Modèle pour gérer les comptes utilisateurs
const sendEmail = require('../config/mailer'); // Fonction pour envoyer des emails

// Classe d'erreur personnalisée pour gérer les erreurs
class AppError extends Error {
  constructor(message, statusCode) { //méthode spéciale appelée lorsqu'une nouvelle instance de AppError est créée
    super(message);
    this.statusCode = statusCode; // Code de statut HTTP (ex. 404, 500)
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error'; // Détermine si l'erreur est un échec ou une erreur serveur 
    Error.captureStackTrace(this, this.constructor); //aide à identifier où l'erreur s'est produite dans le code.
  }
}

// Fonction pour activer un compte utilisateur
const activateUser = async (req) => {
  const { id } = req.params; // Récupère l'ID de l'utilisateur depuis les paramètres de la requête

  const user = await Compte.findById(id); // Recherche l'utilisateur dans la base de données par son ID
  if (!user) {
    throw new AppError('Utilisateur non trouvé', 404); // Lève une erreur si l'utilisateur n'existe pas
  }

  await Compte.activateUser(id); // Active l'utilisateur en modifiant son statut dans la base de données

  // Contenu HTML de l'email de notification d'activation
  const emailHtml = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <h2 style="color:rgb(15, 47, 82);">🎉 Félicitations, votre compte est activé !</h2>
      <p>Bonjour <strong>${user.nom_utilisateur}</strong>,</p>
      <p>Votre compte a été activé avec succès par l'administrateur.</p>
      <p>Vous pouvez maintenant vous connecter à l'application.</p>
      <hr>
      <p>L'équipe de Web Report</p>
    </div>
  `;

  await sendEmail(user.email, '🎉 Votre compte est activé', emailHtml); // Envoie l'email de confirmation d'activation

  // Retourne un objet indiquant le succès de l'opération
  return { success: true, message: 'Compte activé avec succès', emailSent: true };
};

// Fonction pour désactiver un compte utilisateur
const deactivateUser = async (req) => {
  const { id } = req.params; // Récupère l'ID de l'utilisateur depuis les paramètres
  const { reason } = req.body; // Récupère la raison de la désactivation depuis le corps de la requête

  const user = await Compte.findById(id); // Recherche l'utilisateur par son ID
  if (!user) {
    throw new AppError('Utilisateur non trouvé', 404); // Lève une erreur si l'utilisateur n'existe pas
  }

  await Compte.deactivateUser(id, reason); // Désactive l'utilisateur avec la raison fournie

  // Contenu HTML de l'email de notification de désactivation
  const emailHtml = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <h2 style="color: #d9534f;">❌ Votre compte a été désactivé</h2>
      <p>Bonjour <strong>${user.nom_utilisateur}</strong>,</p>
      <p>Nous regrettons de vous informer que votre compte a été désactivé.</p>
      <p><strong>Raison :</strong> ${reason}</p>
      <hr>
      <p>Pour toute information complémentaire, veuillez contacter l'administrateur.</p>
    </div>
  `;

  await sendEmail(user.email, '❌ Votre compte a été désactivé', emailHtml); // Envoie l'email de notification

  // Retourne un objet indiquant le succès de l'opération
  return { success: true, message: 'Compte désactivé avec succès', emailSent: true };
};

// Fonction pour récupérer le nombre de comptes en attente d'activation
const getPendingCount = async () => {
  const pendingCount = await Compte.getPendingCount(); // Appelle la méthode du modèle pour compter les comptes en attente
  return { pendingCount }; // Retourne le nombre de comptes en attente
};

// Fonction pour récupérer la liste des utilisateurs
const getUsers = async (req) => {
  const dateDeCreation = req.query.date_de_creation; // Récupère la date de création depuis les paramètres de requête
  return await Compte.getUsers(dateDeCreation); // Récupère les utilisateurs, filtrés par date si spécifiée
};

// Fonction pour supprimer un utilisateur
const deleteUser = async (req) => {
  const { id } = req.params; // Récupère l'ID de l'utilisateur depuis les paramètres
 
  const user = await Compte.findById(id); // Recherche l'utilisateur par son ID
  if (!user) {
    throw new AppError('Utilisateur non trouvé', 404); // Lève une erreur si l'utilisateur n'existe pas
  }

  const deleted = await Compte.deleteUser(id); // Supprime l'utilisateur
  if (!deleted) {
    throw new AppError('La suppression a échoué', 500); // Lève une erreur si la suppression échoue
  }

  // Retourne un objet indiquant le succès de la suppression
  return { success: true, message: 'Utilisateur supprimé avec succès', deletedId: id };
};

// Fonction pour ajouter un nouvel utilisateur
const addUser = async (req) => {
  const { matricule, nom_utilisateur, email, mot_de_passe, role, site } = req.body;

  // Vérifie si le matricule ou l'email existe déjà
  const { matriculeExists, emailExists } = await Compte.checkExistingUser(matricule, email);
  if (matriculeExists) {
    throw new AppError('Ce matricule est déjà utilisé', 409);
  }
  if (emailExists) {
    throw new AppError('Cet email est déjà associé à un compte', 409);
  }

  console.log("mot de passe est : ", mot_de_passe);
  const hashedPassword = await bcrypt.hash(mot_de_passe, 10);

  // Récupérer l'email de l'administrateur depuis le token JWT
  const ajouter_par = req.user.email; // Assurez-vous que req.user contient l'email de l'admin (via middleware d'authentification)

  await Compte.createCompte(matricule, nom_utilisateur, email, hashedPassword, role, site, ajouter_par);

  req.io.emit('new_account_request');

  return { success: true, message: 'Utilisateur enregistré avec succès' };
};

// Fonction pour modifier un utilisateur existant
const updateUser = async (req) => {
  const { id } = req.params; // Récupère l'ID de l'utilisateur
  const { matricule, nom_utilisateur, email, role, site } = req.body; // Récupère les nouvelles données

  const oldUser = await Compte.findById(id); // Recherche l'utilisateur existant
  if (!oldUser) {
    throw new AppError('Utilisateur non trouvé', 404); // Lève une erreur si l'utilisateur n'existe pas
  }

  // Vérifie si le matricule ou l'email est déjà utilisé par un autre compte
  const { matriculeExists, emailExists } = await Compte.checkExistingUser(matricule, email);
  if (matriculeExists && matricule !== oldUser.matricule) {//Cette condition vérifie si le matricule fourni est déjà utilisé par un autre compte et s’il est différent du matricule actuel de l’utilisateur
    throw new AppError('Ce matricule est déjà utilisé', 409); // Lève une erreur si le matricule est déjà pris
  }
  if (emailExists && email !== oldUser.email) {
    throw new AppError('Cet email est déjà associé à un compte', 409); // Lève une erreur si l'email est déjà pris
  }

  const updateData = { matricule, nom_utilisateur, email, role, site }; // Prépare les données à mettre à jour
  const updated = await Compte.updateUser(id, updateData); // Met à jour l'utilisateur
  if (!updated) {
    throw new AppError('La mise à jour a échoué', 500); // Lève une erreur si la mise à jour échoue
  }

  const newUser = await Compte.findById(id); // Récupère les nouvelles données de l'utilisateur
  const changes = []; // Liste des modifications effectuées
  if (oldUser.matricule !== newUser.matricule) changes.push(`Matricule : ${oldUser.matricule} → ${newUser.matricule}`);
  if (oldUser.nom_utilisateur !== newUser.nom_utilisateur) changes.push(`Nom d'utilisateur : ${oldUser.nom_utilisateur} → ${newUser.nom_utilisateur}`);
  if (oldUser.email !== newUser.email) changes.push(`Email : ${oldUser.email} → ${newUser.email}`);
  if (oldUser.role !== newUser.role) changes.push(`Rôle : ${oldUser.role} → ${newUser.role}`);
  if (oldUser.site !== newUser.site) changes.push(`Site : ${oldUser.site} → ${newUser.site}`);

  // Contenu HTML de l'email de notification des modifications
  const emailHtml = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <h2 style="color:rgb(15, 47, 82);">🔐 Modification de votre compte</h2>
      <p>Bonjour <strong>${newUser.nom_utilisateur}</strong>,</p>
      <p>Les informations de votre compte ont été modifiées. Voici les changements effectués :</p>
      <ul>
        ${changes.map(change => `<li>${change}</li>`).join('')}// Transforme chaque modification en élément de liste HTML (<li>) et les concatène en une seule chaîne
      </ul>
      <p>Si vous n'êtes pas à l'origine de ces modifications, veuillez contacter l'administrateur immédiatement.</p>
      <hr>
      <p>Merci de votre confiance,</p>
      <p><em>L'équipe de Web Report</em></p>
    </div>
  `;

  await sendEmail(newUser.email, '🔐 Modification de votre compte', emailHtml); // Envoie l'email de notification

  // Retourne un objet indiquant le succès de l'opération
  return { success: true, message: 'Utilisateur mis à jour avec succès', emailSent: true };
};

// Exportation des fonctions pour utilisation dans d'autres modules
module.exports = {
  activateUser,
  deactivateUser,
  getPendingCount,
  getUsers,
  deleteUser,
  addUser,
  updateUser
};