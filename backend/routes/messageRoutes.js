const express = require('express');
const router = express.Router();
const controllerMessage = require('../controllers/messageController');
const authMiddleware = require('../middleware/authMiddleware');

// Obtenir la liste des contacts récents
router.get('/contacts', authMiddleware, async (req, res) => {
  try {
    const contacts = await controllerMessage.getContacts(req);
    res.json(contacts);
  } catch (error) {
    console.error('Erreur dans GET /contacts:', error);
    res.status(500).json({
      error: 'Échec du chargement des contacts',
      ...(process.env.NODE_ENV === 'development' && { details: error.message })
    });
  }
});

// Nouvelle route pour GET /messages (optionnel, si vous préférez cet endpoint)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const contacts = await controllerMessage.getContacts(req);
    res.json(contacts);
  } catch (error) {
    console.error('Erreur dans GET /messages:', error);
    res.status(500).json({
      error: 'Échec du chargement des contacts',
      ...(process.env.NODE_ENV === 'development' && { details: error.message })
    });
  }
});

// Obtenir une conversation avec un utilisateur spécifique
router.get('/conversation/:email', authMiddleware, async (req, res) => {
  try {
    const messages = await controllerMessage.getConversation(req);
    res.json(messages);
  } catch (error) {
    console.error('Erreur dans GET /conversation/:email:', error);
    res.status(500).json({
      error: 'Échec du chargement de la conversation',
      ...(process.env.NODE_ENV === 'development' && { details: error.message })
    });
  }
});

// Rechercher des utilisateurs
router.get('/search-users', authMiddleware, async (req, res) => {
  try {
    const users = await controllerMessage.searchUsers(req);
    res.json(users);
  } catch (error) {
    console.error('Erreur dans GET /search-users:', error);
    res.status(error.message === 'La requête doit contenir au moins 2 caractères' ? 400 : 500).json({
      error: error.message,
      ...(process.env.NODE_ENV === 'development' && { details: error.message })
    });
  }
});

// Envoyer un nouveau message
router.post('/send', authMiddleware, async (req, res) => {
  try {
    const newMessage = await controllerMessage.sendMessage(req);
    res.status(201).json(newMessage);
  } catch (error) {
    console.error('Erreur dans POST /send:', error);
    res.status(
      error.message === 'Destinataire et message requis' ? 400 :
      error.message === 'Destinataire introuvable' ? 404 : 500
    ).json({
      error: error.message,
      ...(process.env.NODE_ENV === 'development' && { details: error.message })
    });
  }
});

// Supprimer un message spécifique
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await controllerMessage.deleteMessage(req);
    res.json(result);
  } catch (error) {
    console.error('Erreur dans DELETE /:id:', error);
    res.status(error.message === 'Message non trouvé ou déjà supprimé' ? 404 : 500).json({
      error: error.message,
      ...(process.env.NODE_ENV === 'development' && { details: error.message })
    });
  }
});



// Supprimer une conversation complète
router.delete('/conversation/:email', authMiddleware, async (req, res) => {
  try {
    const result = await controllerMessage.deleteConversation(req);
    res.json(result);
  } catch (error) {
    console.error('Erreur dans DELETE /conversation/:email:', error);
    res.status(error.message === 'Aucun message à supprimer ou conversation déjà supprimée' ? 404 : 500).json({
      error: error.message,
      ...(process.env.NODE_ENV === 'development' && { details: error.message })
    });
  }
});

module.exports = router;