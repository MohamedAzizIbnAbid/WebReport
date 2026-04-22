// Importation des hooks et des dépendances nécessaires
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import '../styles/ResetPassword.css';
import { FaEye, FaEyeSlash } from 'react-icons/fa'; // Importation des icônes pour le masquage du mot de passe
// Déclaration du composant fonctionnel ResetPassword
const ResetPassword = () => {
  // Récupération du token depuis l'URL avec useParams
  const { token } = useParams();

  // État pour stocker les données du formulaire (mot de passe et confirmation)
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: ''
  });

  // État pour gérer les messages d'erreur ou de succès
  const [message, setMessage] = useState({ text: '', type: '' });

  // État pour suivre la validité du token ('checking', 'valid', 'invalid')
  const [tokenStatus, setTokenStatus] = useState('checking');

  // État pour stocker l'email de l'utilisateur associé au token
  const [userEmail, setUserEmail] = useState('');

  // État pour afficher ou masquer le mot de passe
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Hook pour gérer la navigation dans l'application
  const navigate = useNavigate();

  // useEffect pour vérifier la validité du token au chargement du composant
  useEffect(() => {
    // Fonction asynchrone pour vérifier le token
    const verifyToken = async () => {
      console.log('Verifying token:', token); // Journalisation du token 
      try {
        // Requête GET pour vérifier le token via l'API
        const response = await axios.get(
          `http://localhost:5000/api/auth/verify-reset-token/${token}`
        );
        console.log('Verification response:', response.data); // Journalisation de la réponse
        if (response.data.success) {
          // Si le token est valide, met à jour l'état
          setTokenStatus('valid');
          setUserEmail(response.data.email); // Stocke l'email de l'utilisateur
        } else {
          // Si le token est invalide, met à jour l'état avec un message d'erreur
          setTokenStatus('invalid');
          setMessage({
            text: response.data.message || 'Lien de réinitialisation invalide',
            type: 'error'
          });
        }
      } catch (error) {
        // Gestion des erreurs lors de la vérification du token
        console.error('Verification error:', error.response?.data); // Journalisation de l'erreur
        setTokenStatus('invalid');
        setMessage({
          text: error.response?.data?.message || 'Erreur de vérification du token',
          type: 'error'
        });
      }
    };
    verifyToken(); // Appel de la fonction de vérification
  }, [token]); // Déclenche l'effet à chaque changement du token

  // Fonction pour gérer la soumission du formulaire
  const handleSubmit = async (e) => {
    e.preventDefault(); // Empêche le rechargement de la page

    // Vérifie si le token est valide avant de continuer
    if (tokenStatus !== 'valid') return;

    // Vérifie que tous les champs sont remplis
    if (!formData.password || !formData.confirmPassword) {
      setMessage({ text: 'Tous les champs sont requis', type: 'error' });
      return;
    }

    // Vérifie si les mots de passe correspondent
    if (formData.password !== formData.confirmPassword) {
      setMessage({ text: 'Les mots de passe ne correspondent pas', type: 'error' });
      return;
    }

    // Expression régulière pour valider la complexité du mot de passe
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(formData.password)) {
      setMessage({
        text: 'Le mot de passe doit contenir 8 caractères minimum avec majuscule, minuscule, chiffre et caractère spécial',
        type: 'error'
      });
      return;
    }

    try {
      // Requête POST pour réinitialiser le mot de passe via l'API
      const response = await axios.post(
        `http://localhost:5000/api/auth/reset-password/${token}`,
        { mot_de_passe: formData.password }
      );

      // Affiche un message de succès
      setMessage({
        text: response.data.message || 'Mot de passe réinitialisé avec succès',
        type: 'success'
      });

      // Redirige vers la page de connexion après 3 secondes
      setTimeout(() => navigate('/login'), 1500);
    } catch (error) {
      // Gestion des erreurs lors de la réinitialisation
      setMessage({
        text: error.response?.data?.message || 'Erreur lors de la réinitialisation',
        type: 'error'
      });
    }
  };

  

  // Affichage si le token est invalide
  if (tokenStatus === 'invalid') {
    return (
      <div className="password-reset__background-container">
        <div className="password-reset__main-container">
          <div className="password-reset__invalid-token-container">
            <h2 className="password-reset__invalid-token-title">Lien invalide</h2>
            <p className="password-reset__invalid-token-message">{message.text}</p>
            <button 
              onClick={() => navigate('/forgot-password')}
              className="password-reset__request-new-link"
            >
              Demander un nouveau lien
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Affichage du formulaire de réinitialisation si le token est valide
  return (
    <div className="password-reset__background-container">
      <div className="password-reset__main-container">
        <h2 className="password-reset__title">Réinitialisation du mot de passe</h2>
        <p className="password-reset__user-email">
          <div className='couleurEmail'>Pour l'email:</div> <strong>{userEmail}</strong>
        </p>
        
        {/* Affichage des messages d'erreur ou de succès */}
        {message.text && (
          <div className={`password-reset__message-container password-reset__message--${message.type}`}>
            {message.text}
          </div>
        )}

        {/* Formulaire de réinitialisation du mot de passe */}
        <form onSubmit={handleSubmit} className="password-reset__form-container">
          <div className="password-reset__input-group">
            <label htmlFor="password" className="password-reset__input-label">
              Nouveau mot de passe
            </label>
            <div className="password-reset__password-container">
            <input
            id="password"
            type={showPassword ? "text" : "password"}
            value={formData.password}
            onChange={(e) => {
            e.target.setCustomValidity(''); // Réinitialiser le message
            setFormData({...formData, password: e.target.value});
            }}
            onInvalid={(e) => {
             if (!e.target.value) {
             e.target.setCustomValidity('Veuillez saisir un mot de passe.');
                 } else if (e.target.value.length < 8) {
              e.target.setCustomValidity('Le mot de passe doit contenir au moins 8 caractères.');
                }
             }}
            required
           minLength="8"
           className="password-reset__input-field"
           placeholder="Saisir votre nouveau mot de passe"
               />

              <span 
                className="password-reset__toggle-password"
                onClick={() => setShowPassword(!showPassword)} // Bascule la visibilité du mot de passe
              >
                {showPassword ?  <FaEyeSlash /> : <FaEye />} {/* Icône pour afficher/masquer */}
              </span>
            </div>
          </div>
          
          <div className="password-reset__input-group">
            <label htmlFor="confirmPassword" className="password-reset__input-label">
              Confirmer le mot de passe
            </label>
            <div className="password-reset__password-container">

            <input
              id="confirmPassword"
             type={showConfirmPassword ? "text" : "password"}
                value={formData.confirmPassword}
             onChange={(e) => {
                e.target.setCustomValidity('');
                     setFormData({...formData, confirmPassword: e.target.value});
                   }}
                   onInvalid={(e) => {
                     if (!e.target.value) {
                   e.target.setCustomValidity('Veuillez confirmer votre mot de passe.');
                  } else if (e.target.value.length < 8) {
                 e.target.setCustomValidity('Le mot de passe doit contenir au moins 8 caractères.');
                  }
                  }}
                required
                minLength="8"
                   className="password-reset__input-field"
                 placeholder="Retaper votre mot de passe"
           />

              <span 
                className="password-reset__toggle-password"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)} // Bascule la visibilité de la confirmation
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />} {/* Icône pour afficher/masquer */}
              </span>
            </div>
          </div>
          
          <button type="submit" className="password-reset__submit-button">
            Réinitialiser le mot de passe
          </button>
        </form>
      </div>
    </div>
  );
};

// Exportation du composant pour utilisation ailleurs
export default ResetPassword;