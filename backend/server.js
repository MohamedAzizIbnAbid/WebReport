const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const path = require('path');
const fs = require('fs');

// Initialisation de l'application Express
const app = express();
const server = http.createServer(app);

// Middlewares globaux
app.use(cors());
app.use(express.json());//rendant les données accessibles via req.body

// Initialisation Socket.IO 
const { initSocket, getIo } = require('./socket');
const io = initSocket(server);/*Initialise Socket.IO en passant le serveur HTTP (server) à la fonction 
initSocket, ce qui permet la gestion des connexions WebSocke*/

// Ajouter io à toutes les requêtes
app.use((req, res, next) => {
  req.io = getIo();
  next();
});

// Import des routes
const authRoutes = require('./routes/authRoutes');
const utilisateurRoutes = require('./routes/userRoutes');
const incidentRoutes = require('./routes/incidentRoutes');
const messageRoutes = require('./routes/messageRoutes');
const accountRoutes = require('./routes/profilRoutes');

// Déclaration des routes
app.use('/api/auth', authRoutes);
app.use('/api', incidentRoutes);
app.use('/api/utilisateurs', utilisateurRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/account', accountRoutes);

// Gestion des erreurs 404
app.use((req, res, next) => {
  res.status(404).json({ message: 'Route non trouvée' });
});

// Gestion des erreurs globales
app.use((err, req, res, next) => {
  console.error('Erreur:', err.stack);
  res.status(500).json({ message: 'Erreur interne du serveur' });
});

// Lancement du serveur
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});