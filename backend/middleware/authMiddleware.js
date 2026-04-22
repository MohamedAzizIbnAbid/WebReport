const jwt = require('jsonwebtoken');

// Middleware d'authentification pour vérifier les tokens JWT
const authMiddleware = (req, res, next) => {
  // Extraire le token de l'en-tête Authorization en supprimant le préfixe 'Bearer '
  const token = req.header('Authorization')?.replace('Bearer ', '');
  // Enregistrer le token pour le débogage
  console.log('Token:', token);
  
  // Vérifier si le token est absent
  if (!token) {
    // Renvoyer une erreur 401 si aucun token n'est fourni
    return res.status(401).json({ message: 'Accès refusé. Token manquant.' });
  }

  try {
    // Vérifier et décoder le token avec la clé secrète JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Enregistrer les informations décodées du token pour le débogage
    console.log('Decoded user:', decoded);
    // Attacher les informations décodées à l'objet de requête pour une utilisation ultérieure
    req.user = decoded;

    // Vérifier si l'utilisateur a un rôle autorisé (employé ou administrateur)
    if (req.user.role !== 'employe' && req.user.role !== 'administrateur') {
      // Renvoyer une erreur 403 si le rôle n'est pas autorisé
      return res.status(403).json({ message: 'Accès refusé. Réservé aux utilisateurs et administrateurs.' });
    }

    // Passer au middleware suivant ou à la route principale
    next();
  } catch (error) {
    // Enregistrer l'erreur de vérification du token pour le débogage
    console.error('Token verification error:', error);
    // Renvoyer une erreur 400 si le token est invalide
    res.status(400).json({ message: 'Token invalide.' });
  }
};

// Exporter le middleware pour utilisation dans d'autres parties de l'application
module.exports = authMiddleware;