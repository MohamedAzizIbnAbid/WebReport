const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const Compte = require('./models/compteModel');
const Message = require('./models/messageModel');
let io;

// Pour stocker les sockets actifs par utilisateur
const userSockets = new Map(); 

const emitToUser = (email, event, data) => { //Envoie un événement WebSocket (comme receive_message) à toutes les connexions actives d’un utilisateur spécifique.
  const sockets = userSockets.get(email);
  if (sockets && sockets.size > 0) {
    sockets.forEach(socket => {
      socket.emit(event, data);
    });
  }
};

const initSocket = (server) => { //Configure et initialise Socket.IO sur le serveur HTTP (server).
  io = socketIo(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      methods: ['GET', 'POST']
      
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) throw new Error('Authentification requise');

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await Compte.findByEmail(decoded.email);
      
      if (!user || user.statut !== 1) {
        throw new Error('Compte non valide ou désactivé');
      }

      socket.user = {
        id: user.id,
        email: user.email,
        nom_utilisateur: user.nom_utilisateur,
        role: user.role,
        lastLogin: user.lastLogin
      };
      
      next();
    } catch (error) {
      console.error('Socket auth error:', error.message);
      next(new Error('Authentification échouée'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`Nouvelle connexion: ${socket.user.email} (ID: ${socket.id})`);

    // Gestion des sockets par utilisateur
    if (!userSockets.has(socket.user.email)) {
      userSockets.set(socket.user.email, new Set());
    }
    userSockets.get(socket.user.email).add(socket);

    try {
      // Mettre à jour lastLogin lors de la connexion
      await Compte.updateLastLogin(socket.user.email);
      const updatedUser = await Compte.findByEmail(socket.user.email);
    } catch (error) {
      console.error('Erreur lors de l\'initialisation de la connexion:', error);
      socket.emit('error', { message: 'Erreur serveur lors de la connexion' });
    }

    // Envoi de message
    socket.on('send_message', async ({ receiver, message }, callback = () => {}) => {
      try {
        if (!receiver || !message?.trim()) {
          throw new Error('Destinataire et message requis');
        }

        const recipient = await Compte.findByEmail(receiver);
        if (!recipient || recipient.statut !== 1) {
          throw new Error('Destinataire introuvable ou compte désactivé');
        }

        const newMessage = await Message.createMessage(
          socket.user.email,
          receiver,
          message
        );

        // Formatage du message pour le client
        const messageForClient = {
          ...newMessage,
          date: new Date(newMessage.date),
          
        };

        // Émission aux parties concernées
        emitToUser(socket.user.email, 'receive_message', messageForClient);
        emitToUser(receiver, 'receive_message', messageForClient);

        // Émettre une notification dans le navbar pour le destinataire
        if (socket.user.email !== receiver) {
          emitToUser(receiver, 'new_notification', { 
            sender: socket.user.email,
            senderName: socket.user.nom_utilisateur,
            message
          });
        }
      
        callback({ status: 'success', message: messageForClient });
      } catch (error) {
        console.error('Erreur envoi message:', error);
        callback({ status: 'error', message: error.message });
      }
    });

    // Suppression de conversation
    socket.on('delete_conversation', async ({ receiver }, callback = () => {}) => {
      try {
        const deletedCount = await Message.deleteConversation(socket.user.email, receiver);
        
        emitToUser(socket.user.email, 'conversation_deleted', { receiver });
        emitToUser(receiver, 'conversation_deleted', { receiver: socket.user.email });
        
        callback({ status: 'success', deletedCount });
      } catch (error) {
        console.error('Erreur suppression conversation:', error);
        callback({ status: 'error', message: error.message });
      }
    });
    
    // Typing indicator
    socket.on('typing', ({ to }) => {
      emitToUser(to, 'user_typing', { 
        from: socket.user.email,
        fromName: socket.user.nom_utilisateur
      });
    });

    socket.on('stop_typing', ({ to }) => {
      emitToUser(to, 'user_stop_typing', { 
        from: socket.user.email 
      });
    });
    
    // Suppression de message
    socket.on('delete_message', async ({ messageId }, callback = () => {}) => {
      try {
        const result = await Message.deleteMessage(messageId, socket.user.email);
    
        if (result && result.success) {
          // Notifier uniquement l'émetteur
          emitToUser(socket.user.email, 'message_deleted', { messageId });
          
          callback({ status: 'success' });
        } else {
          throw new Error('Échec de la suppression du message');
        }
      } catch (error) {
        console.error('Erreur suppression message:', error);
        callback({ status: 'error', message: error.message });
      }
    });

    // Gestion de la déconnexion
    socket.on('disconnect', () => {
      console.log(`Déconnexion: ${socket.user.email} (ID: ${socket.id})`);
      const sockets = userSockets.get(socket.user.email);
      if (sockets) {
        sockets.delete(socket);
        if (sockets.size === 0) {
          userSockets.delete(socket.user.email);
        }
      }
      
    });

    socket.on('error', (error) => {
      console.error(`Erreur Socket: ${socket.user.email}`, error);
    });
  });

  // Gestion des erreurs globales
  io.on('error', (error) => {
    console.error('Erreur Socket.IO:', error);
  });
};

const getIo = () => {
  if (!io) throw new Error('Socket.IO non initialisé');
  return io;
};

module.exports = { initSocket, getIo, emitToUser };