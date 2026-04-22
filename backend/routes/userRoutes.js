
// Importation du module Express, un framework pour créer des applications web et des API en Node.js
const express = require('express');

// Création d'une instance de routeur Express pour définir et gérer les routes spécifiques aux utilisateurs
const router = express.Router();

// Importation du modèle Compte, qui permet d'interagir directement avec la base de données pour les opérations sur les comptes utilisateurs
const Compte = require('../models/compteModel');

// Importation du middleware d'authentification, utilisé pour vérifier les tokens JWT et sécuriser l'accès aux routes
const authMiddleware = require('../middleware/authMiddleware');

// Importation du contrôleur utilisateur, qui contient la logique métier pour les opérations sur les utilisateurs (activation, suppression, etc.)
const userController = require('../controllers/userController');

// Route pour activer un utilisateur spécifique via une requête PUT à l'URL /activate/:id
router.put('/activate/:id', authMiddleware, async (req, res) => {
    // Utilisation d'un bloc try-catch pour gérer les erreurs potentielles
    try {
        // Appel de la fonction activateUser du contrôleur, qui active un utilisateur en fonction de l'ID fourni dans l'URL
        const result = await userController.activateUser(req);
        // Envoi de la réponse JSON avec le résultat de l'opération (par exemple, { success: true})
        res.json(result);
    } catch (error) {
        // Gestion des erreurs : envoi d'une réponse avec un code d'état 
        res.status(error.statusCode || 500).json({
            success: false, // Indique que l'opération a échoué
            message: error.message || 'Erreur serveur' // Message d'erreur spécifique ou message générique
        });
    }
});

// Route pour désactiver un utilisateur spécifique via une requête PUT à l'URL /deactivate/:id
router.put('/deactivate/:id', authMiddleware, async (req, res) => {
    try {
        // Appel de la fonction deactivateUser du contrôleur pour désactiver l'utilisateur spécifié par l'ID
        const result = await userController.deactivateUser(req);
        // Envoi de la réponse JSON avec le résultat de l'opération
        res.json(result);
    } catch (error) {
        // Gestion des erreurs : retourne un code d'état et un message d'erreur
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || 'Erreur serveur'
        });
    }
});

// Route pour récupérer le nombre de comptes en attente d'activation via une requête GET à l'URL /pending-count
router.get('/pending-count', authMiddleware, async (req, res) => {
    try {
        // Appel de la fonction getPendingCount du contrôleur pour obtenir le nombre de comptes en attente
        const result = await userController.getPendingCount();
        // Envoi de la réponse JSON avec le résultat (par exemple, { success: true, count: 5 })
        res.json(result);
    } catch (error) {
        // Gestion des erreurs : retourne un code d'état et un message d'erreur
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || 'Erreur serveur'
        });
    }
});

// Route pour récupérer la liste de tous les utilisateurs via une requête GET à l'URL /
router.get('/', authMiddleware, async (req, res) => {
    try {
        // Appel de la fonction getUsers du contrôleur pour récupérer la liste des utilisateurs
        const result = await userController.getUsers(req);
        // Envoi de la réponse JSON avec la liste des utilisateurs
        res.json(result);
    } catch (error) {
        // Gestion des erreurs : retourne un code d'état et un message d'erreur
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || 'Erreur serveur'
        });
    }
});

// Route pour supprimer un utilisateur spécifique via une requête DELETE à l'URL /:id
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        // Appel de la fonction deleteUser du contrôleur pour supprimer l'utilisateur spécifié par l'ID
        const result = await userController.deleteUser(req);
        // Envoi de la réponse JSON avec le résultat de l'opération
        res.json(result);
    } catch (error) {
        // Gestion des erreurs : retourne un code d'état et un message d'erreur
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || 'Erreur serveur'
        });
    }
});

// Route pour ajouter un nouvel utilisateur via une requête POST à l'URL /
router.post('/', authMiddleware, async (req, res) => {
    try {
        // Appel de la fonction addUser du contrôleur pour créer un nouvel utilisateur avec les données du corps de la requête
        const result = await userController.addUser(req);
        // Envoi de la réponse JSON avec le résultat, utilisant le code d'état 201 (Créé)
        res.status(201).json(result);
    } catch (error) {
        // Gestion des erreurs : retourne un code d'état et un message d'erreur
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || 'Erreur serveur'
        });
    }
});

// Route pour modifier un utilisateur spécifique via une requête PUT à l'URL /:id
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        // Appel de la fonction updateUser du contrôleur pour mettre à jour les informations de l'utilisateur spécifié
        const result = await userController.updateUser(req);
        // Envoi de la réponse JSON avec le résultat de l'opération
        res.json(result);
    } catch (error) {
        // Gestion des erreurs : retourne un code d'état et un message d'erreur
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || 'Erreur serveur'
        });
    }
});

// Exportation du routeur pour qu'il puisse être intégré dans l'application principale Express
module.exports = router;
