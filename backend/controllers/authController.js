// Importation de jsonwebtoken pour la gestion des tokens JWT
const jwt = require('jsonwebtoken');
// Importation de bcrypt pour le hachage et la vérification des mots de passe
const bcrypt = require('bcrypt');
// Importation du modèle Compte pour interagir avec la base de données
const Compte = require('../models/compteModel');
// Importation de la fonction d'envoi d'emails
const sendEmail = require('../config/mailer');
// Importation de l'instance Socket.IO
const { getIo } = require('../socket');
// Définition de l'objet authController contenant les méthodes d'authentification
const authController = {
  register: async (req, res) => {
    const { matricule, nom_utilisateur, email, mot_de_passe, role, site } = req.body;

    try {
   // Vérification si le matricule et l'email existe déjà
      const { matriculeExists, emailExists } = await Compte.checkExistingUser(matricule, email);
      
      if (matriculeExists) {
        return res.status(409).json({ 
          success: false,
          message: 'Ce matricule est déjà utilisé.',
          field: 'matricule',
          code: 'MATRICULE_EXISTS'
        });
      }

      if (emailExists) {
        return res.status(409).json({ 
          success: false,
          message: 'Cet email est déjà utilisé.',
          field: 'email',
          code: 'EMAIL_EXISTS'
        });
      }

      const hashedPassword = await bcrypt.hash(mot_de_passe, 10);
      const newUser = await Compte.createCompte(matricule, nom_utilisateur, email, hashedPassword, role, site);

      // Émettre un événement Socket.IO pour notifier les administrateurs
      const io = getIo();
      const eventPayload = {
        user: {
          id: newUser.id,
          matricule,
          nom_utilisateur,
          email,
          role,
          site,
          created_at: new Date().toISOString()
        },
        created_by: req.user ? req.user.email : 'public'
      };
      io.emit('new_account_request', eventPayload);
      

      res.status(201).json({ 
        success: true,
        message: 'Compte créé avec succès. En attente de validation.',
        user: {
          id: newUser.id,
          nom_utilisateur,
          email,
          role,
          site
        }
      });

    } catch (error) {
      console.error('Erreur register:', {
        error: error.message,
        stack: error.stack,
        body: req.body,
        timestamp: new Date().toISOString()
      });
      
      res.status(500).json({ 
        success: false,
        message: 'Erreur lors de la création du compte.',
        error: error.message,
        code: 'SERVER_ERROR'
      });
    }
  },

  // Méthode pour accepter une inscription en attente
  acceptRegistration: async (req, res) => {
    // Extraire l'ID de l'utilisateur depuis les paramètres de la requête
    const { id } = req.params;

    try {
      // Vérifier si l'utilisateur existe dans la base de données
      const user = await Compte.findById(id);
      if (!user) {
        return res.status(404).json({ 
          success: false,
          message: 'Utilisateur non trouvé.',
          code: 'USER_NOT_FOUND'
        });
      }

      // Mettre à jour le statut du compte à 1 (actif)
      await Compte.updateStatus(id, 1);

      // Préparer le contenu HTML de l'email de confirmation d'activation
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <h2 style="color:rgb(15, 47, 82);">🎉 Félicitations, votre compte est activé !</h2>
          <p>Bonjour <strong>${user.nom_utilisateur}</strong>,</p>
          <p>Votre compte a été activé avec succès par l'administrateur.</p>
          <p>Vous pouvez maintenant vous connecter à l'application.</p>
          <hr>
          <p>L'équipe de support</p>
        </div>
      `;

      // Envoyer l'email de confirmation à l'utilisateur
      await sendEmail(user.email, '🎉 Votre compte est activé', emailHtml);

      // Répondre avec un statut 200 (succès) et un message
      res.status(200).json({ 
        success: true,
        message: 'Compte activé avec succès.'
      });

    } catch (error) {
      // Enregistrer l'erreur avec des détails pour le débogage
      console.error('Erreur acceptRegistration:', {
        error: error.message,
        stack: error.stack,
        id,
        timestamp: new Date().toISOString()
      });
      
      // Répondre avec une erreur 500 en cas d'échec
      res.status(500).json({ 
        success: false,
        message: 'Erreur lors de l\'activation du compte.',
        error: error.message,
        code: 'SERVER_ERROR'
      });
    }
  },

  // Méthode pour rejeter une inscription
  rejectRegistration: async (req, res) => {
    // Extraire l'ID de l'utilisateur et la raison du rejet depuis la requête
    const { id } = req.params;
    const { reason } = req.body;

    // Vérifier que la raison du rejet est fournie
    if (!reason) {
      return res.status(400).json({ 
        success: false,
        message: 'La raison du rejet est obligatoire.',
        code: 'MISSING_REASON'
      });
    }

    try {
      // Vérifier si l'utilisateur existe dans la base de données
      const user = await Compte.findById(id);
      if (!user) {
        return res.status(404).json({ 
          success: false,
          message: 'Utilisateur non trouvé.',
          code: 'USER_NOT_FOUND'
        });
      }

      // Mettre à jour le statut du compte à 2 (rejeté)
      await Compte.updateStatus(id, 2);
      // Enregistrer la raison du rejet
      await Compte.updateRejectionReason(id, reason);

      // Préparer le contenu HTML de l'email de notification de rejet
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <h2 style="color: #d9534f;">❌ Votre inscription a été rejetée</h2>
          <p>Bonjour <strong>${user.nom_utilisateur}</strong>,</p>
          <p>Nous regrettons de vous informer que votre inscription a été rejetée.</p>
          <p><strong>Raison :</strong> ${reason}</p>
          <hr>
          <p>Pour toute information complémentaire, veuillez contacter l'administrateur.</p>
        </div>
      `;

      // Envoyer l'email de notification à l'utilisateur
      await sendEmail(user.email, '❌ Votre inscription a été rejetée', emailHtml);

      // Répondre avec un statut 200 (succès) et un message
      res.status(200).json({ 
        success: true,
        message: 'Compte rejeté avec succès.'
      });

    } catch (error) {
      // Enregistrer l'erreur avec des détails pour le débogage
      console.error('Erreur rejectRegistration:', {
        error: error.message,
        stack: error.stack,
        id,
        reason,
        timestamp: new Date().toISOString()
      });
      
      // Répondre avec une erreur 500 en cas d'échec
      res.status(500).json({ 
        success: false,
        message: 'Erreur lors du rejet du compte.',
        error: error.message,
        code: 'SERVER_ERROR'
      });
    }
  },

 // Méthode pour connecter un utilisateur
 login: async (req, res) => {
  const { email, mot_de_passe } = req.body;
  if (!email || !mot_de_passe) {
    return res.status(400).json({
      success: false,
      message: 'Email et mot de passe sont obligatoires.',
      code: 'MISSING_CREDENTIALS'
    });
  }
  try {
    console.log('Tentative de connexion pour email:', email);
    const user = await Compte.findByEmail(email);
    console.log('Utilisateur trouvé:', user ? 'Oui' : 'Non');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Identifiants incorrects.',
        code: 'INVALID_CREDENTIALS'
      });
    }
    console.log('Statut du compte:', user.statut);
    if (user.statut === 0) {
      return res.status(403).json({
        success: false,
        message: 'Votre compte est en attente de validation.',
        code: 'ACCOUNT_PENDING'
      });
    }
    if (user.statut === 2) {
      return res.status(403).json({
        success: false,
        message: `Votre compte est désactivé. Raison : ${user.raison_desactivation || 'Non spécifiée'}`,
        code: 'ACCOUNT_DEACTIVATED'
      });
    }
    if (user.statut !== 1) {
      return res.status(403).json({
        success: false,
        message: 'Votre compte n\'est pas actif.',
        code: 'ACCOUNT_NOT_ACTIVE'
      });
    }
    console.log('Vérification du mot de passe');
    const validPassword = await bcrypt.compare(mot_de_passe, user.mot_de_passe);
    console.log('Utilisateur trouvé:', user ? 'Oui' : 'Non');
    console.log('Mot de passe fourni:', mot_de_passe);
    console.log('Mot de passe haché stocké:', user.mot_de_passe);
    console.log('Résultat bcrypt.compare:', validPassword);
    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants incorrects.',
        code: 'INVALID_CREDENTIALS'
      });
    }
    console.log('Génération du token JWT');
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET non défini dans les variables d\'environnement');
    }
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        statut: user.statut
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );
    console.log('Mise à jour de lastLogin pour user ID:', user.id);
    await Compte.updateLastLogin(user.email);
    console.log('Connexion réussie pour user ID:', user.id);
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        nom_utilisateur: user.nom_utilisateur,
        email: user.email,
        role: user.role,
        site: user.site
      }
    });
  } catch (error) {
    console.error('Erreur login:', {
      error: error.message,
      stack: error.stack,
      email,
      timestamp: new Date().toISOString()
    });
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la connexion.',
      error: error.message,
      code: 'SERVER_ERROR'
    });
  }
},

  // Méthode pour demander une réinitialisation de mot de passe
  forgotPassword: async (req, res) => {
    // Extraire l'email depuis le corps de la requête
    const { email } = req.body;
  
    try {
      // Rechercher l'utilisateur par email
      const user = await Compte.findByEmail(email);
      if (!user) {
        return res.status(404).json({ 
          success: false,
          message: "L'adresse n'est pas trouvée",
          code: "EMAIL_NOT_FOUND"
        });
      }
  
      // Vérifier si un token de réinitialisation valide existe déjà
      if (user.resetToken && new Date(user.resetTokenExpiry) > new Date()) {
        return res.status(400).json({ 
          success: false,
          message: "Un lien de réinitialisation valide existe déjà. Veuillez utiliser ce lien ou attendre son expiration.",
          code: "EXISTING_TOKEN"
        });
      }
  
      // Générer un nouveau token de réinitialisation avec une expiration de 1 heure
      const resetToken = jwt.sign({ id: user.id }, process.env.JWT_RESET_SECRET || process.env.JWT_SECRET, { 
        expiresIn: "1h" 
      });
      const resetTokenExpiry = new Date(Date.now() + 3600000);
  
      // Stocker le token et sa date d'expiration dans la base de données
      await Compte.updateResetToken(user.id, resetToken, resetTokenExpiry);
      console.log("Stored reset token:", resetToken, "Expiry:", resetTokenExpiry);
  
      // Créer l'URL de réinitialisation et envoyer l'email
      const resetUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/reset-password/${resetToken}`;
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <h2 style="color:rgb(15, 47, 82);">🔐 Réinitialisation de mot de passe</h2>
          <p>Bonjour <strong>${user.nom_utilisateur}</strong>,</p>
          <p>Vous avez demandé à réinitialiser votre mot de passe.</p>
          <p>Cliquez sur le lien ci-dessous pour procéder :</p>
          <p style="text-align: center; margin: 20px 0;">
            <a href="${resetUrl}" style="background-color: #1a365d; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
              Réinitialiser mon mot de passe
            </a>
          </p>
          <p><small>Ce lien expirera dans 1 heure. Utilisez le lien du dernier email reçu.</small></p>
          <p>Si vous n'êtes pas à l'origine de cette demande, veuillez ignorer cet email.</p>
        </div>
      `;
  
      // Envoyer l'email de réinitialisation
      await sendEmail(user.email, "🔐 Réinitialisation de votre mot de passe", emailHtml);
  
      // Répondre avec un statut 200 (succès) et un message
      res.status(200).json({ 
        success: true,
        message: "Un email est envoyé à cette adresse mail"
      });
    } catch (error) {
      // Enregistrer l'erreur avec des détails pour le débogage
      console.error("Erreur forgotPassword:", {
        error: error.message,
        stack: error.stack,
        email,
        timestamp: new Date().toISOString()
      });
      // Répondre avec une erreur 500 en cas d'échec
      res.status(500).json({ 
        success: false,
        message: "Erreur lors de la demande de réinitialisation.",
        code: "SERVER_ERROR"
      });
    }
  },

  // Méthode pour vérifier un token de réinitialisation
  verifyResetToken: async (req, res) => {
    // Extraire le token depuis les paramètres de la requête
    const { token } = req.params;
  
    try {
      // Enregistrer la tentative de vérification du token
      console.log('Verifying token:', token);
      // Vérifier la validité du token avec la clé secrète
      const decoded = jwt.verify(token, process.env.JWT_RESET_SECRET || process.env.JWT_SECRET);
      console.log('Decoded token:', decoded);
  
      // Rechercher l'utilisateur associé au token
      const user = await Compte.findByResetToken(token);
      console.log('User found:', user);
      if (!user) {
        return res.status(400).json({ 
          success: false,
          message: 'Lien invalide ou expiré.',
          code: 'INVALID_TOKEN'
        });
      }
  
      // Vérifier si le token a expiré
      console.log('Reset token expiry:', user.resetTokenExpiry, 'Current time:', new Date());
      if (new Date(user.resetTokenExpiry) < new Date()) {
        // Effacer le token s'il est expiré
        await Compte.clearResetToken(user.id);
        return res.status(400).json({ 
          success: false,
          message: 'Lien expiré.',
          code: 'EXPIRED_TOKEN'
        });
      }
  
      // Répondre avec un statut 200 (succès) et l'email de l'utilisateur
      res.status(200).json({ 
        success: true,
        email: user.email,
        message: 'Token valide.'
      });
    } catch (error) {
      // Enregistrer l'erreur avec des détails pour le débogage
      console.error('Erreur verifyResetToken:', {
        error: error.message,
        stack: error.stack,
        token,
        timestamp: new Date().toISOString()
      });
  
      // Gérer les erreurs spécifiques liées au token
      if (error.name === 'TokenExpiredError') {
        return res.status(400).json({ 
          success: false,
          message: 'Lien expiré.',
          code: 'EXPIRED_TOKEN'
        });
      }
      if (error.name === 'JsonWebTokenError') {
        return res.status(400).json({ 
          success: false,
          message: 'Lien invalide.',
          code: 'INVALID_TOKEN'
        });
      }
  
      // Répondre avec une erreur 500 en cas d'échec
      res.status(500).json({ 
        success: false,
        message: 'Erreur lors de la vérification du lien.',
        code: 'SERVER_ERROR'
      });
    }
  },

  // Méthode pour réinitialiser le mot de passe
  resetPassword: async (req, res) => {
    // Extraire le token et le nouveau mot de passe depuis la requête
    const { token } = req.params;
    const { mot_de_passe } = req.body;

    // Vérifier que le mot de passe est fourni
    if (!mot_de_passe) {
      return res.status(400).json({ 
        success: false,
        message: 'Le mot de passe est obligatoire.',
        code: 'MISSING_PASSWORD'
      });
    }
    try {
      // Vérifier la validité du token avec la clé secrète
      const decoded = jwt.verify(token, process.env.JWT_RESET_SECRET || process.env.JWT_SECRET);
      
      // Rechercher l'utilisateur associé au token
      const user = await Compte.findByResetToken(token);
      if (!user) {
        return res.status(400).json({ 
          success: false,
          message: 'Lien invalide ou expiré.',
          code: 'INVALID_TOKEN'
        });
      }

      // Vérifier si le token est éxpiré
      if (new Date(user.resetTokenExpiry) < new Date()) {
        // Effacer le token s'il est expiré
        await Compte.clearResetToken(user.id);
        return res.status(400).json({ 
          success: false,
          message: 'Lien expiré.',
          code: 'EXPIRED_TOKEN'
        });
      }

      // Hacher le nouveau mot de passe avec bcrypt
      const hashedPassword = await bcrypt.hash(mot_de_passe, 10);
      
      // Mettre à jour le mot de passe et effacer le token de réinitialisation
      await Compte.updatePassword(user.id, hashedPassword);
      await Compte.clearResetToken(user.id);

      // Préparer le contenu HTML de l'email de confirmation
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <h2 style="color:rgb(15, 47, 82);">✅ Mot de passe modifié</h2>
          <p>Bonjour <strong>${user.nom_utilisateur}</strong>,</p>
          <p>Votre mot de passe a été réinitialisé avec succès.</p>
          <p>Si vous n'êtes pas à l'origine de cette modification, veuillez contacter immédiatement le support.</p>
        </div>
      `;

      // Envoyer l'email de confirmation
      await sendEmail(user.email, '✅ Votre mot de passe a été modifié', emailHtml);

      // Répondre avec un statut 200 (succès) et un message
      res.status(200).json({ 
        success: true,
        message: 'Mot de passe réinitialisé avec succès.'
      });

    } catch (error) {
      // Gérer les erreurs spécifiques liées au token
      if (error.name === 'TokenExpiredError') {
        return res.status(400).json({ 
          success: false,
          message: 'Lien expiré.',
          code: 'EXPIRED_TOKEN'
        });
      }
      if (error.name === 'JsonWebTokenError') {
        return res.status(400).json({ 
          success: false,
          message: 'Lien invalide.',
          code: 'INVALID_TOKEN'
        });
      }
      
      // Enregistrer l'erreur avec des détails pour le débogage
      console.error('Erreur resetPassword:', {
        error: error.message,
        stack: error.stack,
        token,
        timestamp: new Date().toISOString()
      });
      
      // Répondre avec une erreur 500 en cas d'échec
      res.status(500).json({ 
        success: false,
        message: 'Erreur lors de la réinitialisation du mot de passe.',
        code: 'SERVER_ERROR'
      });
    }
  }
};

// Exporter l'objet authController pour utilisation dans d'autres modules
module.exports = authController;