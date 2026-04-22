import React, { useState } from 'react'; // Importation de React et du hook useState pour gérer l'état local
import { useNavigate } from 'react-router-dom'; // Importation du hook useNavigate pour la navigation
import axios from 'axios'; // Importation d'axios pour effectuer des requêtes HTTP
import '../styles/Login.css'; // Importation du fichier CSS pour le style du composant
import { FaEye, FaEyeSlash } from 'react-icons/fa'; // Importation des icônes pour afficher/masquer le mot de passe

// Déclaration du composant fonctionnel Login
const Login = () => {
  // Déclaration des états locaux avec useState
  const [email, setEmail] = useState(''); // État pour stocker l'email saisi par l'utilisateur
  const [motDePasse, setMotDePasse] = useState(''); // État pour stocker le mot de passe saisi
  const [messageErreur, setMessageErreur] = useState(''); // État pour afficher les messages d'erreur
  const [showPassword, setShowPassword] = useState(false); // État pour gérer l'affichage du mot de passe
  const [isLoading, setIsLoading] = useState(false); // État pour indiquer si une requête est en cours
  const navigate = useNavigate(); // Initialisation de useNavigate pour rediriger l'utilisateur

  // Fonction pour gérer la soumission du formulaire de connexion
  const handleLogin = async (e) => {
    e.preventDefault(); // Empêche le rechargement de la page lors de la soumission
    setIsLoading(true); // Active l'état de chargement
    setMessageErreur(''); // Réinitialise les messages d'erreur

    try {
      // Génération d'un identifiant de session unique basé sur l'horodatage
      const sessionId = Date.now().toString();
      console.log('Nouveau sessionId:', sessionId); // Log pour débogage
      sessionStorage.setItem('sessionId', sessionId); // Stocke l'identifiant de session dans sessionStorage

      // Envoi de la requête POST à l'API pour authentifier l'utilisateur
      const response = await axios.post(
        'http://localhost:5000/api/auth/login', // URL de l'API
        { email, mot_de_passe: motDePasse }, // Données envoyées (email et mot de passe)
        { headers: { 'Content-Type': 'application/json' } } // En-tête de la requête
      );
      console.log('Réponse API:', response.data); // Log de la réponse 

      // Vérification si la connexion est réussie et si un token est reçu
      if (response.data.success && response.data.token) {
        const { token, user } = response.data; // Extraction du token et des données utilisateur
        console.log('Données utilisateur:', user); // Log des données utilisateur

        // Stockage des informations dans localStorage avec l'identifiant de session
        localStorage.setItem(`token_${sessionId}`, token);
        localStorage.setItem(`role_${sessionId}`, user.role);
        localStorage.setItem(`email_${sessionId}`, user.email);
        localStorage.setItem(`userId_${sessionId}`, user.id);
        localStorage.setItem(`name_${sessionId}`, user.nom_utilisateur || '');
        localStorage.setItem(`lastLogin_${sessionId}`, new Date().toLocaleString());

        // Log des données stockées 
        console.log('Données stockées:', {
          token,
          role: user.role,
          email: user.email,
          userId: user.id,
          name: user.nom_utilisateur
        });

        // Ajout du token dans les en-têtes par défaut d'axios pour les futures requêtes
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        console.log('Redirection vers /home'); // Log avant redirection
        navigate('/home'); // Redirection vers la page d'accueil
      } else {
        // Gestion d'une réponse invalide de l'API
        console.error('Réponse invalide:', response.data);
        setMessageErreur(response.data.message || 'Erreur lors de la connexion');
      }
    } catch (error) {
      // Gestion des erreurs lors de la requête
      console.error('Erreur lors de la connexion:', error);
      if (error.response) {
        // Erreur renvoyée par le serveur avec une réponse
        setMessageErreur(error.response.data.message || 'Erreur lors de la connexion');
      } else if (error.request) {
        // Aucune réponse du serveur
        setMessageErreur('Le serveur ne répond pas.');
      } else {
        // Erreur inattendue
        setMessageErreur('Une erreur inattendue est survenue');
      }
    } finally {
      // Désactivation de l'état de chargement après la requête
      setIsLoading(false);
    }
  };

  // Rendu du composant
  return (
    // Conteneur principal de la page de connexion
    <div className="login-page__body">
      <div className="login-component">
        <div className="login-component__card">
          {/* Formulaire de connexion */}
          <form onSubmit={handleLogin} className="login-form">
            <h2 className="login-component__title">Connexion</h2>
            {/* Affichage du message d'erreur si présent */}
            {messageErreur && (
              <p className="login-form__error-message">{messageErreur}</p>
            )}
            {/* Champ pour l'email */}
            <div className="login-form__group">
              <label htmlFor="email" className="login-form__label">Email</label>
              <input
                 type="email"
                 id="email"
                 value={email}
                 onChange={e => {
                 e.target.setCustomValidity('');
                 setEmail(e.target.value);
                 }}
                 onInvalid={e => {
                 e.target.setCustomValidity('Veuillez saisir votre adresse email.');
                 }}
                 required
                 autoComplete="email"
                 className="login-form__input"
                 placeholder="Adresse@gmail.com"
              />

            </div>
            {/* Champ pour le mot de passe */}
            <div className="login-form__group">
              <label htmlFor="motDePasse" className="login-form__label">Mot de passe</label>
              <div className="login-form__password-container">
              <input
                 type={showPassword ? 'text' : 'password'}
                 id="motDePasse"
                 value={motDePasse}
                 onChange={e => {
                 e.target.setCustomValidity('');
                 setMotDePasse(e.target.value);
                 }}
                 onInvalid={e => {
                 e.target.setCustomValidity('Veuillez saisir votre mot de passe.');
                 }}
                 required
                 autoComplete="current-password"
                 className="login-form__input"
                 placeholder="Saisir votre mot de passe"
              />

                {/* Icône pour afficher/masquer le mot de passe */}
                <span
                  className="login-form__toggle-password"
                  onClick={() => setShowPassword(!showPassword)} // Bascule l'état showPassword
                  role="button"
                  tabIndex={0}
                  aria-label={showPassword ? 'Cacher le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </span>
              </div>
            </div>

            {/* Bouton de soumission du formulaire */}
            <button
              type="submit"
              className="login-form__submit-btn"
              disabled={isLoading} // Désactivé pendant le chargement
            >
              {isLoading ? 'Connexion en cours...' : 'Se connecter'}
            </button>
            
            {/* Séparateur visuel */}
            <div className="login-form__divider">ou</div>
            {/* Bouton pour rediriger vers la page d'inscription */}
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="login-form__secondary-btn"
            >
              Créer un compte
            </button>
            {/* Lien pour mot de passe oublié */}
            <a
              href="/forgot-password"
              onClick={e => { e.preventDefault(); navigate('/forgot-password'); }} // Redirection programmatique
              className="login-form__link"
            >
              Mot de passe oublié ?
            </a>
          </form>
        </div>
      </div>
    </div>
  );
};

// Exportation du composant pour utilisation ailleurs
export default Login;