const bcrypt = require('bcrypt');
const Compte = require('../models/compteModel');

class AppError extends Error {
  constructor(message, statusCode, field = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.field = field;
    Error.captureStackTrace(this, this.constructor);
  }
}

exports.updateAccount = async (req, res) => {
  try {
    const { id, username, email, currentPassword, newPassword, matricule, site } = req.body;

    // Vérifie si l'utilisateur essaie de modifier un autre compte
    if (parseInt(id) !== parseInt(req.user.id)) {
      throw new AppError('Non autorisé à modifier ce compte', 403);
    }

    // Recherche l'utilisateur dans la base de données par son ID
    const user = await Compte.findById(id);
    if (!user) {
      throw new AppError('Utilisateur non trouvé', 404);
    }

    // Vérifie le mot de passe actuel uniquement si un nouveau mot de passe est fourni
    if (newPassword) {
      if (!currentPassword) {
        throw new AppError('Le mot de passe actuel est requis pour changer le mot de passe', 400, 'currentPassword');
      }
      const isMatch = await bcrypt.compare(currentPassword, user.mot_de_passe);
      if (!isMatch) {
        throw new AppError('Mot de passe actuel incorrect', 400, 'currentPassword');
      }
    }

    // Vérifie si le matricule ou l'email est déjà utilisé par un autre compte
    const { matriculeExists, emailExists } = await Compte.checkExistingUser(matricule, email);
    if (emailExists && email !== user.email) {
      throw new AppError('Cette adresse email est déjà utilisée par un autre compte', 409, 'email');
    }
    if (matricule && matriculeExists && matricule !== user.matricule) {
      throw new AppError('Ce numéro de matricule est déjà attribué à un autre utilisateur', 409, 'matricule');
    }

    // Prépare les données à mettre à jour
    const updateData = {
      nom_utilisateur: username,
      email,
      matricule,
      site
    };

    // Ajoute le mot de passe uniquement si un nouveau mot de passe est fourni
    if (newPassword) {
      updateData.mot_de_passe = await bcrypt.hash(newPassword, 10);
    }

    // Met à jour l'utilisateur dans la base de données
    const updated = await Compte.updateAccount(id, updateData);
    if (!updated) {
      throw new AppError('Échec de la mise à jour en base de données', 500);
    }

    // Récupère les nouvelles données de l'utilisateur
    const updatedUser = await Compte.findById(id);

    // Envoie une réponse JSON avec les données mises à jour
    res.json({
      success: true,
      message: 'Compte mis à jour avec succès',
      data: {
        username: updatedUser.nom_utilisateur,
        email: updatedUser.email,
        matricule: updatedUser.matricule,
        site: updatedUser.site
      }
    });
  } catch (error) {
    console.error('Erreur dans updateAccount:', error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Erreur serveur lors de la mise à jour du compte',
      field: error.field || 'general',
      error: true
    });
  }
};