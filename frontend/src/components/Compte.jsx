// Importation des hooks React pour gérer l'état et les effets secondaires
import React, { useState, useEffect } from 'react';
// Importation du hook de navigation de react-router-dom
import { useNavigate } from 'react-router-dom';
// Importation des icônes de la bibliothèque react-icons pour l'interface utilisateur
import { FaUserEdit, FaLock, FaEnvelope, FaSave, FaTimes, FaEye, FaEyeSlash, FaIdCard, FaBuilding } from 'react-icons/fa';
// Importation du fichier de styles CSS pour le composant
import '../styles/Compte.css';
// Importation d'axios pour effectuer des requêtes HTTP
import axios from 'axios';
// Importation du composant Navbar pour la barre de navigation
import Navbar from './Navbar';

// Définition de l'URL de base pour l'API, utilisant une variable d'environnement ou une valeur par défaut
const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Fonction pour récupérer l'identifiant de session depuis le sessionStorage
const getSessionId = () => sessionStorage.getItem('sessionId');

// Fonction utilitaire pour récupérer une valeur du localStorage en utilisant une clé composite basée sur l'ID de session
const getItem = key => {
  const sid = getSessionId();
  return sid ? localStorage.getItem(`${key}_${sid}`) : null; // Construit une clé composite: ${key}_${sid} (ex: "userId_1748283896606")
};

// Définition du composant principal Compte
const Compte = () => {
  // Hook pour naviguer entre les routes
  const navigate = useNavigate();
  
  // État pour stocker les données de l'utilisateur
  const [userData, setUserData] = useState({
    id: '',
    username: '',
    email: '',
    role: '',
    matricule: '',
    site: ''
  });
  
  // État pour gérer les données du formulaire de modification
  const [formData, setFormData] = useState({
    id: '',
    username: '',
    email: '',
    currentPassword: '',
    newPassword: '',
    matricule: '',
    site: ''
  });
  
  // État pour activer/désactiver le mode édition
  const [editMode, setEditMode] = useState(false);
  // État pour gérer les erreurs de validation ou d'API
  const [errors, setErrors] = useState({
    general: '',
    email: '',
    matricule: '',
    currentPassword: '',
    newPassword: ''
  });
  // État pour afficher les messages de succès
  const [success, setSuccess] = useState('');
  // États pour afficher/masquer les mots de passe
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  // État pour afficher la confirmation (non utilisé dans le code actuel)
  const [showConfirmation] = useState(false);
  // État pour afficher la boîte de dialogue de confirmation avant sauvegarde
  const [showSaveConfirmation, setShowSaveConfirmation] = useState(false);
  // État pour gérer l'affichage d'un indicateur de chargement
  const [isLoading, setIsLoading] = useState(false);

  // Hook useEffect pour vérifier l'authentification et charger les données de l'utilisateur
  useEffect(() => {
    const role = getItem('role');
    const statut = getItem('statut');

    // Redirection si le rôle n'est pas employé ou administrateur
    if (!role || (role !== 'employe' && role !== 'administrateur')) {
      navigate('/home');
      return;
    }
    // Redirection si l'utilisateur n'est pas connecté (statut = 0)
    if (statut === "0") {
      navigate('/login');
      return;
    }

    // Appel de la fonction pour récupérer les données de l'utilisateur
    fetchUserData();
  }, []); // Dépendances vides pour exécuter l'effet une seule fois au montage

  // Fonction asynchrone pour récupérer les données de l'utilisateur via l'API
  const fetchUserData = async () => {
    try {
      const token = getItem('token');
      const userId = getItem('userId');
      
      // Vérification de la présence du token et de l'userId, sinon redirection
      if (!token || !userId) {
        navigate('/login');
        return;
      }



//Consulter profil
      // Requête GET pour récupérer les données de l'utilisateur
      const response = await axios.get(`${API_BASE}/api/account/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = response.data;

      // Vérification du succès de la requête
      if (!data.success) {
        throw new Error(data.message || 'Erreur de chargement');
      }

      // Mise à jour des données utilisateur dans l'état
      setUserData({
        id: data.user.id,
        username: data.user.username,
        email: data.user.email,
        role: data.user.role,
        matricule: data.user.matricule || '',
        site: data.user.site || ''
      });
      
      // Initialisation des données du formulaire avec les données utilisateur
      setFormData({
        id: data.user.id,
        username: data.user.username,
        email: data.user.email,
        currentPassword: '',
        newPassword: '',
        matricule: data.user.matricule || '',
        site: data.user.site || ''
      });
    } catch (err) {
      // Gestion des erreurs en mettant à jour l'état des erreurs
      setErrors(prev => ({
        ...prev,
        general: err.response?.data?.message || err.message || 'Erreur de connexion au serveur'
      }));
    }
  };

  // Gestion des changements dans les champs du formulaire
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    // Mise à jour des données du formulaire
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Réinitialisation des erreurs associées au champ modifié
    setErrors(prev => ({
      ...prev,
      [name]: '',
      general: ''
    }));
  };

  // Fonction de validation du formulaire
  const validateForm = () => {
    let isValid = true;
    const newErrors = {
      email: '',
      matricule: '',
      currentPassword: '',
      newPassword: '',
      general: ''
    };

    // Validation de l'email avec une expression régulière
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Veuillez entrer un email valide";
      isValid = false;
    }

    // Validation du matricule (au moins 4 chiffres) pour employés et administrateurs
    if ((userData.role === 'administrateur' || userData.role === 'employe') && !/^\d{4,}$/.test(formData.matricule)) {
      newErrors.matricule = "Le matricule doit contenir au moins 4 chiffres";
      isValid = false;
    }

    // Validation du nouveau mot de passe (si fourni)
    if (formData.newPassword) {
      const passwordRegex = /(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}/;
      if (!passwordRegex.test(formData.newPassword)) {
        newErrors.newPassword = "Le nouveau mot de passe doit contenir au moins 8 caractères, dont majuscules, minuscules, chiffres et caractères spéciaux";
        isValid = false;
      }
    }

    // Mise à jour des erreurs
    setErrors(newErrors);
    return isValid;
  };

  // Gestion de la soumission du formulaire avec confirmation
  const handleSubmitConfirmation = (e) => {
    e.preventDefault();
    if (validateForm()) {
      setShowSaveConfirmation(true); // Affichage de la boîte de dialogue de confirmation
    }
  };

  // Fonction pour réinitialiser le formulaire après une modification réussie
  const resetForm = () => {
    setFormData(prev => ({
      ...prev,
      currentPassword: '', // Réinitialisation du mot de passe actuel
      newPassword: '' // Réinitialisation du nouveau mot de passe
    }));
    setShowCurrentPassword(false); // Réinitialisation de l'affichage du mot de passe actuel
    setShowNewPassword(false); // Réinitialisation de l'affichage du nouveau mot de passe
  };

  // Gestion de la soumission finale des modifications
  const handleSubmit = async () => {
    setShowSaveConfirmation(false);
    setIsLoading(true); // Activation de l'indicateur de chargement
    
    // Réinitialisation des erreurs et messages de succès
    setErrors({
      general: '',
      email: '',
      matricule: '',
      currentPassword: '',
      newPassword: ''
    });
    
    setSuccess('');

    try {
      const token = getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      // Préparation des données à envoyer à l'API
      const updateData = {
        id: formData.id,
        username: formData.username,
        email: formData.email,
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword || undefined,
        matricule: formData.matricule,
        site: formData.site
      };



       //Modifier profil
      // Requête PUT pour mettre à jour les données utilisateur
      const response = await axios.put(`${API_BASE}/api/account/update`, updateData, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const data = response.data;
      console.log('Update response:', data); // Log pour le débogage

      // Vérification du succès de la requête
      if (!data.success) {
        throw new Error(data.message || 'Erreur lors de la mise à jour', {
          cause: {
            field: data.field || 'general',
            statusCode: data.statusCode || 400
          }
        });
      }

      // Mise à jour du localStorage avec les nouvelles données
      const sid = getSessionId();
      if (sid) {
        localStorage.setItem(`name_${sid}`, formData.username);
        localStorage.setItem(`email_${sid}`, formData.email);
      }

      // Mise à jour des données utilisateur dans l'état
      setUserData(prev => ({
        ...prev,
        username: formData.username,
        email: formData.email,
        matricule: formData.matricule,
        site: formData.site
      }));

      // Réinitialisation du formulaire (uniquement les champs de mot de passe)
      resetForm();

      // Affichage du message de succès
      setSuccess('Modifications enregistrées avec succès!');
      setTimeout(() => {
        setSuccess('');
        setEditMode(false); // Désactivation du mode édition
      }, 1500);

    } catch (err) {
      // Log détaillé pour le débogage
      console.error('Error in handleSubmit:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
        cause: err.cause
      });

      // Gestion des erreurs
      let field = 'general';
      let message = 'Erreur de connexion au serveur';

      if (err.response && err.response.data) {
        field = err.response.data.field || 'general';
        message = err.response.data.message || err.message;
      } else if (err.cause) {
        field = err.cause.field || 'general';
        message = err.message;
      }

      setErrors(prev => ({
        ...prev,
        [field]: message,
        general: field === 'general' ? message : ''
      }));
    } finally {
      setIsLoading(false); // Désactivation de l'indicateur de chargement
    }
  };

  // Rendu du composant
  return (
    <div className="account-dashboard no-scroll">
      <Navbar /> {/* Affichage de la barre de navigation */}
      
      <div className="account-content">
        {/* Affichage des erreurs générales */}
        {errors.general && <div className="account-alert account-alert--error">{errors.general}</div>}
        {/* Affichage du message de succès */}
        {success && <div className="account-alert account-alert--success">{success}</div>}
        {/* Boîte de dialogue de confirmation (non utilisé dans le code actuel) */}
        {showConfirmation && (
          <div className="account-confirmation">
            <div className="confirmation-content">
              <p>Modifications enregistrées avec succès!</p>
            </div>
          </div>
        )}

        {/* Affichage du profil en mode lecture seule */}
        {!editMode ? (
          <div className="account-profile">
            <h3 className='account-title'>Mon Compte</h3>
            <div className="profile-details">
              {/* Affichage des informations utilisateur */}
              <div className="detail-row">
                <div className="detail-card">
                  <span className="detail-label">Nom d'utilisateur:</span>
                  <span className="detail-value">{userData.username}</span>
                </div>
                <div className="detail-card">
                  <span className="detail-label">Matricule:</span>
                  <span className="detail-value">{userData.matricule}</span>
                </div>
              </div>
              <div className="detail-row">
                <div className="detail-card">
                  <span className="detail-label">Email:</span>
                  <span className="detail-value">{userData.email}</span>
                </div>
              </div>
              <div className="detail-row">
                <div className="detail-card">
                  <span className="detail-label">Site:</span>
                  <span className="detail-value">{userData.site}</span>
                </div>
              </div>
              <div className="detail-row">
                <div className="detail-card">
                  <span className="detail-label">Rôle:</span>
                  <span className={`detail-value detail-value--${userData.role}`}>
                    {userData.role === 'administrateur' ? 'Administrateur' : 'Employé'}
                  </span>
                </div>
              </div>
            </div>
            {/* Bouton pour passer en mode édition */}
            <button 
              className="account-btn account-btn--edit" 
              onClick={() => setEditMode(true)}
            >
              <FaUserEdit /> Modifier le profil
            </button>
          </div>
        ) : (
          <>
            {/* Formulaire de modification du profil */}
            <form className="account-form" onSubmit={handleSubmitConfirmation}>
              <h3 className='account-title'>Modifier Votre Compte</h3>
              <div className="form-row">
                {/* Champ pour le nom d'utilisateur */}
                <div className="form-field">
                  <label><FaUserEdit /> Nom d'utilisateur</label>
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleInputChange}
                    required
                    className={`form-input ${errors.username ? 'input-error' : ''}`}
                  />
                </div>
                {/* Champ pour le matricule */}
                <div className="form-field">
                  <label><FaIdCard /> Matricule</label> 
                  <input
                    type="text"
                    name="matricule"
                    value={formData.matricule}
                    onChange={handleInputChange}
                    className={`form-input ${errors.matricule ? 'input-error' : ''}`}
                    placeholder="1234"
                    required
                  />
                  {errors.matricule && (
                    <div className="error-message">
                      <span className="error-icon">!</span>
                      {errors.matricule}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="form-row">
                {/* Champ pour l'email */}
                <div className="form-field">
                  <label><FaEnvelope /> Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    className={`form-input ${errors.email ? 'input-error' : ''}`}
                  />
                  {errors.email && (
                    <div className="error-message">
                      <span className="error-icon">!</span>
                      {errors.email}
                    </div>
                  )}
                </div>
                {/* Champ pour le site (liste déroulante) */}
                <div className="form-field">
                  <label><FaBuilding /> Site</label>
                  <select
                    name="site"
                    value={formData.site}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  >
                    <option value="">{formData.site}</option>
                    <option value="Leoni Mateur Nord">Leoni Mateur Nord</option>
                    <option value="Leoni Mateur Sud">Leoni Mateur Sud</option>
                    <option value="Leoni Sidi Bouali">Leoni Sidi Bouali</option>
                    <option value="Leoni Manzel Hayet">Leoni Manzel Hayet</option>
                    <option value="Leoni Sousse">Leoni Sousse</option>
                  </select>
                </div>
              </div>
              
              <div className="form-row">
                {/* Champ pour le mot de passe actuel */}
                <div className="form-field">
                  <label><FaLock /> Mot de passe actuel</label>
                  <div className="password-input-container">
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    name="currentPassword"
                    value={formData.currentPassword}
                    onChange={(e) => {
                    e.target.setCustomValidity('');
                    handleInputChange(e);
                     }}
                    onInvalid={(e) => {
                    e.target.setCustomValidity('Veuillez entrer votre mot de passe actuel.');
                    }}
                    required
                    autoComplete="current-password" 
                    placeholder="Taper votre mot de passe actuel"
                    className={`form-input ${errors.currentPassword ? 'input-error' : ''}`}
                 />

                    {/* Bouton pour afficher/masquer le mot de passe */}
                    <button 
                      type="button" 
                      className="password-toggle"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    >
                      {showCurrentPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                  {errors.currentPassword && (
                    <div className="error-message">
                      <span className="error-icon">!</span>
                      {errors.currentPassword}
                    </div>
                  )}
                </div>
                {/* Champ pour le nouveau mot de passe */}
                <div className="form-field">
                  <label><FaLock /> Nouveau mot de passe</label>
                  <div className="password-input-container">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      name="newPassword"
                      value={formData.newPassword}
                      onChange={handleInputChange}
                      placeholder="Laisser vide pour ne pas changer"
                      autoComplete="new-password"
                      className={`form-input ${errors.newPassword ? 'input-error' : ''}`}
                    />
                    {/* Bouton pour afficher/masquer le nouveau mot de passe */}
                    <button 
                      type="button" 
                      className="password-toggle"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                  {errors.newPassword && (
                    <div className="error-message">
                      <span className="error-icon">!</span>
                      {errors.newPassword}
                    </div>
                  )}
                  {/* Affichage des exigences du mot de passe */}
                  {formData.newPassword && (
                    <div className="password-requirements">
                      <ul>
                        <li className={formData.newPassword.length >= 8 ? "valid" : "invalid"}>
                          8 caractères
                        </li>
                        <li className={/[A-Z]/.test(formData.newPassword) ? "valid" : "invalid"}>
                          1 majuscule
                        </li>
                        <li className={/[a-z]/.test(formData.newPassword) ? "valid" : "invalid"}>
                          1 minuscule
                        </li>
                        <li className={/\d/.test(formData.newPassword) ? "valid" : "invalid"}>
                          1 chiffre
                        </li>
                        <li className={/[!@#$%^&*(),.?":{}|<>]/.test(formData.newPassword) ? "valid" : "invalid"}>
                          1 caractère spécial
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>
              {/* Boutons pour enregistrer ou annuler */}
              <div className="form-actions">
                <button 
                  type="submit" 
                  className="account-btn account-btn--save"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <span className="spinner"></span>
                      En cours...
                    </>
                  ) : (
                    <>
                      <FaSave /> Enregistrer
                    </>
                  )}
                </button>
                <button 
                  type="button" 
                  className="account-btn account-btn--cancel" 
                  onClick={() => setEditMode(false)}
                  disabled={isLoading}
                >
                  <FaTimes /> Annuler
                </button>
              </div>
            </form>

            {/* Boîte de dialogue de confirmation avant sauvegarde */}
            {showSaveConfirmation && (
              <div className="confirmation-dialog-overlay">
                <div className="confirmation-dialog">
                  <h3>Confirmation</h3>
                  <p>Êtes-vous sûr de vouloir modifier vos informations de profil ?</p>
                  <div className="confirmation-dialog-actions">
                    <button 
                      className="confirmation-btn confirmation-btn--confirm"
                      onClick={handleSubmit}
                    >
                      Oui, confirmer
                    </button>
                    <button 
                      className="confirmation-btn confirmation-btn--cancel"
                      onClick={() => setShowSaveConfirmation(false)}
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
// Exportation du composant pour qu'il puisse être utilisé ailleurs
export default Compte;