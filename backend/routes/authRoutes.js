
// Importation du module Express, un framework pour créer des applications web et des API en Node.js
const express = require('express');

// Création d'une instance de routeur Express pour gérer les routes liées à l'authentification et à l'inscription
const router = express.Router();

// Importation du contrôleur d'authentification, qui contient la logique métier pour l'inscription, la connexion et la gestion des mots de passe
const authController = require('../controllers/authController');

// Importation du middleware d'authentification, utilisé pour protéger les routes nécessitant un token JWT valide
const authMiddleware = require('../middleware/authMiddleware');

// Importation du modèle Compte pour interagir directement avec la base de données pour certaines opérations
const Compte = require('../models/compteModel');

// Route POST pour l'inscription d'un nouvel utilisateur, accessible sans authentification
router.post('/register', authController.register);
// Cette route appelle la fonction register du contrôleur d'authentification
// Elle permet à un nouvel utilisateur de créer un compte sans fournir de token
// Exemple de requête : POST /api/auth/register avec un corps JSON contenant matricule, email, etc.

// Route POST pour la connexion d'un utilisateur, accessible sans authentification
router.post('/login', authController.login);
// Cette route appelle la fonction login du contrôleur pour authentifier un utilisateur
// Elle retourne un token JWT en cas de succès
// Exemple de requête : POST /api/auth/login avec un corps JSON contenant email et mot de passe

// Route POST pour demander la réinitialisation du mot de passe, accessible sans authentification
router.post('/forgot-password', authController.forgotPassword);
// Cette route permet à un utilisateur d'initier une réinitialisation de mot de passe
// Elle envoie un email avec un lien de réinitialisation
// Exemple de requête : POST /api/auth/forgot-password avec un corps JSON contenant l'email

// Route POST pour réinitialiser le mot de passe avec un token, accessible sans authentification
router.post('/reset-password/:token', authController.resetPassword);
// Cette route permet de définir un nouveau mot de passe en utilisant un token de réinitialisation
// Le token est fourni dans l'URL
// Exemple de requête : POST /api/auth/reset-password/abc123 avec un corps JSON contenant le nouveau mot de passe

// Route GET pour vérifier la validité d'un token de réinitialisation, accessible sans authentification
router.get('/verify-reset-token/:token', authController.verifyResetToken);
// Cette route vérifie si un token de réinitialisation est valide
// Exemple de requête : GET /api/auth/verify-reset-token/abc123

// Route GET pour obtenir le statut de l'utilisateur, protégée par le middleware d'authentification
router.get('/user-status', authMiddleware, async (req, res) => {
    try {
        // Recherche de l'utilisateur dans la base de données en utilisant l'ID extrait du token JWT
        const user = await Compte.findById(req.user.id);
        // Vérification de l'existence de l'utilisateur
        if (!user) {
            // Retourne une erreur 404 si l'utilisateur n'est pas trouvé
            return res.status(404).json({ message: 'Utilisateur non trouvé' });
        }
        // Envoi du statut de l'utilisateur (par exemple, actif ou inactif)
        res.json({ statut: user.statut });
    } catch (error) {
        // Journalisation de l'erreur pour le débogage
        console.error('Erreur lors de la récupération du statut:', error);
        // Retourne une erreur 500 avec un message descriptif en cas de problème serveur
        res.status(500).json({ message: 'Erreur interne du serveur', error: error.message });
    }
});

// Route GET pour la page d'accueil, protégée par le middleware d'authentification
router.get('/home', authMiddleware, (req, res) => {
    // Envoi d'un message de bienvenue pour les utilisateurs authentifiés
    // Cette route est accessible uniquement aux utilisateurs avec un token valide
    res.json({ message: 'Bienvenue sur la page d\'accueil' });
});

// Exportation du routeur pour qu'il puisse être utilisé dans l'application principale Express
module.exports = router;
