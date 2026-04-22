const express = require('express');
const router = express.Router();
const Compte = require('../models/compteModel'); // Adjust path if necessary
const authMiddleware = require('../middleware/authMiddleware'); // Adjust path if necessary
const profilController = require('../controllers/ProfilController'); // Point to ProfilController

// Mettre à jour le compte utilisateur
router.put('/update', authMiddleware, profilController.updateAccount);

// Récupérer les informations de l'utilisateur
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await Compte.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.nom_utilisateur,
        email: user.email,
        role: user.role,
        matricule: user.matricule,
        site: user.site,
        date_creation: user.date_creation
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des infos du compte:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des informations'
    });
  }
});

module.exports = router;