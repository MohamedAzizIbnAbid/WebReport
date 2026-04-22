const express = require('express');// Importer le module Express pour créer des routes
const router = express.Router();// Initialiser le routeur Express
const incidentController = require('../controllers/incidentController');// Importer le contrôleur des incidents
const authMiddleware = require('../middleware/authMiddleware');// Importer le middleware d'authentification pour sécuriser les routes

// Définir les routes pour la gestion des incidents
router.get('/incidents', authMiddleware, incidentController.getAllIncidents); // Route GET pour récupérer tous les incidents, protégée par authMiddleware
router.post('/incidents', authMiddleware, incidentController.createIncident); // Route POST pour créer un nouvel incident, protégée par authMiddleware
router.put('/incidents/:id', authMiddleware, incidentController.updateIncident); // Route PUT pour mettre à jour un incident spécifique par son ID, protégée par authMiddleware
router.delete('/incidents/:id', authMiddleware, incidentController.deleteIncident); // Route DELETE pour supprimer un incident spécifique par son ID, protégée par authMiddleware
router.post('/incidents/:id/signal', authMiddleware, incidentController.signalIncident); // Route POST pour signaler un incident spécifique par son ID, protégée par authMiddleware
router.get('/incidents/count', authMiddleware, incidentController.getIncidentCount); // Route GET pour récupérer le nombre d'incidents
// Exporter le routeur pour utilisation dans l'application principale
module.exports = router;