// Importation du modèle Compte pour interagir avec les utilisateurs dans la base de données
const compteModel = require('../models/compteModel');
// Importation du modèle Message pour gérer les messages dans la base de données
const messageModel = require('../models/messageModel');
// Importation de l'instance Socket.IO
const { getIo } = require('../socket');

// Fonction utilitaire pour formater les dates au format ISO pour le client
const formatDateForClient = (date) => {
  if (!date) return null;

  try {
    if (date instanceof Date) {
      return date.toISOString();
    }
    if (typeof date === 'string' && date.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)) {
      return new Date(date).toISOString();
    }
    return new Date(date).toISOString();
  } catch (e) {
    console.error('Error formatting date:', date, e);
    return new Date().toISOString();
  }
};

// Fonction pour gérer la connexion d'un client via WebSocket
const handleConnection = (socket) => {
  console.log('Un utilisateur s\'est connecté:', socket.id);

  socket.on('send_message', async (data) => {
    const { sender, receiver, message } = data;

    if (!sender || !receiver || !message) {
      console.error('Données manquantes:', { sender, receiver, message });
      socket.emit('error', { message: 'Données manquantes' });
      return;
    }

    try {
      const userExists = await compteModel.findByEmail(receiver);

      if (userExists) {
        const newMessage = await messageModel.createMessage(sender, receiver, message);
        // Émettre le message aux deux utilisateurs
        const io = getIo();
        io.to(sender).emit('receive_message', { ...newMessage, date: new Date(newMessage.date) });
        io.to(receiver).emit('receive_message', { ...newMessage, date: new Date(newMessage.date) });
        console.log(`Message envoyé de ${sender} à ${receiver}: ${message}`);
      } else {
        socket.emit('error', { message: 'Destinataire introuvable' });
      }
    } catch (error) {
      console.error('Erreur lors de l\'envoi du message:', error.message);
      socket.emit('error', { message: 'Erreur lors de l\'envoi du message' });
    }
  });

  // Gérer l'événement de suppression de conversation
  socket.on('delete_conversation', async ({ receiver }, callback = () => {}) => {
    try {
      const deletedCount = await messageModel.deleteConversation(socket.user.email, receiver);
      const io = getIo();
      // Notifier les deux utilisateurs
      io.to(socket.user.email).emit('conversation_deleted', { receiver });
      io.to(receiver).emit('conversation_deleted', { receiver: socket.user.email });
      callback({ status: 'success', deletedCount });
    } catch (error) {
      console.error('Erreur suppression conversation:', error);
      callback({ status: 'error', message: error.message });
    }
  });

  socket.on('disconnect', () => {
    console.log('Un utilisateur s\'est déconnecté:', socket.id);
  });
};

// Fonction pour obtenir la liste des contacts récents d'un utilisateur
const getContacts = async (req) => {
  try {
    const recentContacts = await messageModel.getRecentContacts(req.user.email);

    const contactsWithDetails = await Promise.all(
      recentContacts.map(async contact => {
        try {
          const user = await compteModel.findByEmail(contact.contact_email);
          if (!user) return null;
          return {
            email: user.email,
            nom_utilisateur: user.nom_utilisateur,
            matricule: user.matricule,
            site: user.site,
            lastMessageTime: formatDateForClient(contact.last_message_date)
          };
        } catch (error) {
          console.error(`Erreur lors de la récupération des détails pour ${contact.contact_email}:`, error);
          return null;
        }
      })
    );

    return contactsWithDetails.filter(contact => contact !== null);
  } catch (error) {
    console.error('Erreur dans getContacts:', error);
    throw new Error('Échec du chargement des contacts');
  }
};

// Fonction pour obtenir une conversation entre deux utilisateurs
const getConversation = async (req) => {
  try {
    let messages = await messageModel.getMessagesBetweenUsers(
      req.user.email,
      req.params.email,
      req.user.email
    );

    messages = messages.map(msg => ({
      ...msg,
      date: formatDateForClient(msg.date),
     
    }));

    return messages;
  } catch (error) {
    console.error('Error in getConversation:', error);
    throw new Error('Échec du chargement de la conversation');
  }
};

// Fonction pour rechercher des utilisateurs
const searchUsers = async (req) => {
  try {
    const { query } = req.query;

    if (!query || query.length < 2) {
      throw new Error('La requête doit contenir au moins 2 caractères');
    }

    const users = await messageModel.searchUsers(query, req.user.email);
    return users;
  } catch (error) {
    console.error('Error in searchUsers:', error);
    throw error;
  }
};

// Fonction pour envoyer un nouveau message
const sendMessage = async (req) => {
  try {
    const { receiver, message } = req.body;

    if (!receiver || !message) {
      throw new Error('Destinataire et message requis');
    }

    const recipient = await compteModel.findByEmail(receiver);
    if (!recipient) {
      throw new Error('Destinataire introuvable');
    }

    const newMessage = await messageModel.createMessage(
      req.user.email,
      receiver,
      message
    );

    // Notifier les deux utilisateurs via WebSocket
    const io = getIo();
    io.to(req.user.email).emit('receive_message', { ...newMessage, date: new Date(newMessage.date) });
    io.to(receiver).emit('receive_message', { ...newMessage, date: new Date(newMessage.date) });

    return newMessage;
  } catch (error) {
    console.error('Error in sendMessage:', error);
    throw error;
  }
};

// Fonction pour supprimer un message
const deleteMessage = async (req) => {
  try {
    const success = await messageModel.deleteMessage(
      req.params.id,
      req.user.email
    );

    if (!success) {
      throw new Error('Message non trouvé ou déjà supprimé');
    }

    // Notifier les deux utilisateurs via WebSocket
    const io = getIo();
    io.to(success.sender).emit('message_deleted', { messageId: req.params.id });
    io.to(success.receiver).emit('message_deleted', { messageId: req.params.id });

    return { success: true };
  } catch (error) {
    console.error('Error in deleteMessage:', error);
    throw error;
  }
};



// Fonction pour supprimer une conversation complète
const deleteConversation = async (req) => {
  try {
    const deletedCount = await messageModel.deleteConversation(
      req.user.email,
      req.params.email
    );

    if (deletedCount === 0) {
      throw new Error('Aucun message à supprimer ou conversation déjà supprimée');
    }

    // Notifier les deux utilisateurs via WebSocket
    const io = getIo();
    io.to(req.user.email).emit('conversation_deleted', { receiver: req.params.email });
    io.to(req.params.email).emit('conversation_deleted', { receiver: req.user.email });

    return { deletedCount };
  } catch (error) {
    console.error('Error in deleteConversation:', error);
    throw error;
  }
};

// Exporter les fonctions pour utilisation dans d'autres modules
module.exports = {
  handleConnection,
  getContacts,
  getConversation,
  searchUsers,
  sendMessage,
  deleteMessage,
 
  deleteConversation
};