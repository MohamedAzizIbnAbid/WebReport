import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import '../styles/AjoutUtilisateur.css';
import Navbar from './Navbar';
import { FaUserEdit, FaLock, FaEnvelope, FaUserPlus, FaTimes, FaIdCard, FaUserCog, FaBuilding } from 'react-icons/fa';
import { FaEye, FaEyeSlash } from 'react-icons/fa'; // Importation des icônes pour le masquage du mot de passe
// Fonction pour récupérer l'identifiant de session depuis sessionStorage
const getSessionId = () => sessionStorage.getItem('sessionId');

// Fonction pour récupérer un élément du localStorage en fonction de la clé et de l'identifiant de session
const getItem = key => {
  const sid = getSessionId();
  return sid ? localStorage.getItem(`${key}_${sid}`) : null;
};

// Composant principal pour ajouter un nouvel utilisateur
const AjouterUtilisateurs = () => {
  // État pour stocker les données du formulaire
  const [formData, setFormData] = useState({
    matricule: "",
    nom_utilisateur: "",
    email: "",
    mot_de_passe: "",
    confirm_mdps: "",
    role: "",
    site: ""
  });
  // État pour gérer l'affichage du mot de passe
  const [showPassword, setShowPassword] = useState(false);
  // État pour stocker les erreurs de validation
  const [errors, setErrors] = useState({
    matricule: "",
    nom_utilisateur: "",
    email: "",
    mot_de_passe: "",
    confirm_mdps: "",
    role: "",
    site: "",
    general: ""
  });
  // État pour indiquer le succès de l'ajout d'un utilisateur
  const [success, setSuccess] = useState(false);
  // État pour gérer l'état de chargement lors de la soumission
  const [isLoading, setIsLoading] = useState(false);
  // Hook pour gérer la navigation
  const navigate = useNavigate();

  // Effet pour vérifier les autorisations de l'utilisateur au chargement du composant
  useEffect(() => {
    const role = getItem('role');
    const statut = getItem('statut');

    // Redirige vers la page de login si l'utilisateur n'est pas administrateur
    if (role !== 'administrateur') {
      navigate('/login');
    }

    // Redirige vers la page de login si le statut est "0"
    if (statut === "0") {
      navigate('/login');
    }
  }, [navigate]);

  // Gestionnaire pour mettre à jour les champs du formulaire
  const handleChange = (e) => {
    const { name, value } = e.target;//e.target = l'élément qui a déclenché l'événement
    setFormData(prev => ({// Met à jour l'état des champs
      ...prev,// Conserve les données des autres champs
      [name]: value
    }));

    // Mise à jour des erreurs en fonction de la valeur
    if (errors[name]) {  // Vérifie s'il y a une erreur pour ce champ
      setErrors(prev => ({  // Met à jour l'état des erreurs
        ...prev,           // Conserve les autres erreurs
        [name]: "", // Efface l'erreur du champ actuel
        general:"",        
      }));
    }
  };
  

  // Fonction pour valider les données du formulaire
  const validateForm = () => {
    const newErrors = {
      matricule: "",
      nom_utilisateur: "",
      email: "",
      mot_de_passe: "",
      confirm_mdps: "",
      role: "",
      site: "",
      general: ""
    };
    let isValid = true;

    // Validation du matricule : doit contenir au moins 4 chiffres
    if (!/^\d{4,}$/.test(formData.matricule)) {
      newErrors.matricule = "Le matricule doit contenir au moins 4 chiffres";
      isValid = false;
    }

    // Validation du nom d'utilisateur : ne doit pas être vide
    if (!formData.nom_utilisateur) {
      newErrors.nom_utilisateur = "Le nom complet est obligatoire";
      isValid = false;
    }

    // Validation de l'email : doit respecter le format d'une adresse email
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Veuillez entrer un email valide";
      isValid = false;
    }

    // Validation du mot de passe : doit contenir au moins 8 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}/.test(formData.mot_de_passe)) {
      newErrors.mot_de_passe = "Le MDP doit être >8 caractères, majuscule, minuscule, chiffre et spécial";
      isValid = false;
    }

    // Validation de la confirmation du mot de passe : doit correspondre au mot de passe
    if (formData.mot_de_passe !== formData.confirm_mdps) {
      newErrors.confirm_mdps = "Le champs de confirmation ne correspand pas avec le champs mot de passe";
      isValid = false;
    }

    // Validation du rôle : doit être "employe" ou "administrateur"
    if (!['employe', 'administrateur'].includes(formData.role)) {
      newErrors.role = "Veuillez sélectionner un rôle valide (Employé ou Administrateur)";
      isValid = false;
    }

    // Validation du site : doit être sélectionné
    if (!formData.site) {
      newErrors.site = "Veuillez sélectionner un site";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  // Gestionnaire pour soumettre le formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({
      matricule: "",
      nom_utilisateur: "",
      email: "",
      mot_de_passe: "",
      confirm_mdps: "",
      role: "",
      site: "",
      general: ""
    });

    if (!validateForm()) {
      setIsLoading(false);
      return;
    }

    try {
      const token = getItem('token');
      if (!token) {
        setErrors(prev => ({
          ...prev,
          general: 'Session expirée, veuillez vous reconnecter'
        }));
        navigate('/login');
        setIsLoading(false);
        return;
      }

      const response = await axios.post('http://localhost:5000/api/utilisateurs', formData, {
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.status === 201) {
        setSuccess(true);
        setTimeout(() => {
          navigate("/gestion-utilisateurs");
        }, 1500);
      }
    } catch (error) {
      if (error.response) {
        const { status, data } = error.response;
        if (status === 409) {
          // Gestion des erreurs d'unicité pour matricule ou email
          setErrors(prev => ({
            ...prev,
            general: data.message 
          }));
        } else if (status === 401) {
          setErrors(prev => ({
            ...prev,
            general: 'Accès non autorisé, veuillez vous reconnecter'
          }));
          navigate('/login');
        } else {
          setErrors(prev => ({
            ...prev,
            general: 'Erreur de connexion au serveur'
          }));
        }
      } else {
        setErrors(prev => ({
          ...prev,
          general: 'Erreur réseau, veuillez réessayer'
        }));
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Rendu du composant
  return (
    <div className="register-wrapper">
      <Navbar />
      <div className="register-form">
        <h2 className="register-title">Ajouter Un Nouvel Utilisateur</h2>

        {success ? (
          <div className="register-success-message">
            <p>✅ Utilisateur ajouté avec succès !</p>
            <p>Redirection vers la gestion des utilisateurs...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            {/* Affichage des erreurs générales */}
            {errors.general && (
              <div className="incident-error-message">
                <strong>Erreur :</strong> {errors.general}
              </div>
            )}

            <div className="fieldGroup12">
              <div className="field12">
                <label htmlFor="matricule" className="register-label">
                  <FaIdCard /> Matricule*
                  {errors.matricule && <span className="error-text"> - {errors.matricule}</span>}
                </label>
                <input
                  type="text"
                  id="matricule"
                  name="matricule"
                  value={formData.matricule}
                  onChange={handleChange}
                  className={`register-input ${errors.matricule ? 'input-error' : ''}`}
                  placeholder="1234 (4 chiffres minimum)"
                  required
                />
              </div>

              <div className="field12">
                <label htmlFor="nom_utilisateur" className="register-label">
                  <FaUserEdit /> Nom complet*
                  {errors.nom_utilisateur && <span className="error-text"> - {errors.nom_utilisateur}</span>}
                </label>
                <input
                  type="text"
                  id="nom_utilisateur"
                  name="nom_utilisateur"
                  value={formData.nom_utilisateur}
                  onChange={handleChange}
                  className={`register-input ${errors.nom_utilisateur ? 'input-error' : ''}`}
                  placeholder="Votre nom complet"
                  required
                />
              </div>
            </div>

            <div className="field12">
              <label htmlFor="email" className="register-label">
                <FaEnvelope /> Email*
                {errors.email && <span className="error-text"> - {errors.email}</span>}
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className={`register-input ${errors.email ? 'input-error' : ''}`}
                placeholder="exemple@domaine.com"
                required
              />
            </div>

            <div className="fieldGroup12">
              <div className="field12">
                <label htmlFor="mot_de_passe" className="register-labe-motdepasse">
                  <FaLock /> Mot de passe*
                  {errors.mot_de_passe && <span className="error-text"> - {errors.mot_de_passe}</span>}
                </label>
                <div className="register-password-container">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="mot_de_passe"
                    name="mot_de_passe"
                    value={formData.mot_de_passe}
                    onChange={handleChange}
                    className={`register-input ${errors.mot_de_passe ? 'input-error' : ''}`}
                    placeholder="8+ caractères complexes"
                    required
                  />
                  <span
                    onClick={() => setShowPassword(!showPassword)}
                    className="password-cosmic-visibility-toggle"
                    title={showPassword ? "Masquer" : "Afficher"}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </span>
                </div>
              </div>

              <div className="field12">
                <label htmlFor="confirm_mdps" className="register-labe-motdepasse">
                  <FaLock /> Confirmation*
                  {errors.confirm_mdps && <span className="error-text"> - {errors.confirm_mdps}</span>}
                </label>
                <div className="register-password-container">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="confirm_mdps"
                    name="confirm_mdps"
                    value={formData.confirm_mdps}
                    onChange={handleChange}
                    className={`register-input ${errors.confirm_mdps ? 'input-error' : ''}`}
                    placeholder="Retapez votre mot de passe"
                    required
                  />
                  <span
                    onClick={() => setShowPassword(!showPassword)}
                    className="password-cosmic-visibility-toggle"
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </span>
                </div>
              </div>
            </div>

            <div className="fieldGroup12">
              <div className="field12">
                <label htmlFor="role" className="register-label">
                  <FaUserCog /> Rôle*
                  {errors.role && <span className="error-text"> - {errors.role}</span>}
                </label>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className={`register-select ${errors.role ? 'input-error' : ''}`}
                  required
                >
                  <option value="">Sélectionner...</option>
                  <option value="employe">Employé</option>
                  <option value="administrateur">Administrateur</option>
                </select>
              </div>

              <div className="field12">
                <label htmlFor="site" className="register-label">
                  <FaBuilding /> Site*
                  {errors.site && <span className="error-text"> - {errors.site}</span>}
                </label>
                <select
                  id="site"
                  name="site"
                  value={formData.site}
                  onChange={handleChange}
                  className={`register-select ${errors.site ? 'input-error' : ''}`}
                  required
                >
                  <option value="">Sélectionner...</option>
                  <option value="Leoni Mateur Nord">Leoni Mateur Nord</option>
                  <option value="Leoni Mateur Sud">Leoni Mateur Sud</option>
                  <option value="Leoni Sidi Bouali">Leoni Sidi Bouali</option>
                  <option value="Leoni Manzel Hayet">Leoni Manzel Hayet</option>
                  <option value="Leoni Sousse">Leoni Sousse</option>
                </select>
              </div>
            </div>

            <div className="form-actions">
              <button 
                type="submit" 
                className="register-submit-button"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="spinner"></span>
                    En cours...
                  </>
                ) : (
                  <>
                    <FaUserPlus className="button-icon" /> Ajouter
                  </>
                )}
              </button>
              <button 
                type="button" 
                className="register-cancel-button"
                onClick={() => navigate("/gestion-utilisateurs")}
              >
                <FaTimes className="button-icon"/> Annuler
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AjouterUtilisateurs;