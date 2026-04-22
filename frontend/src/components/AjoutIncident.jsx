import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Navbar from './Navbar';
import '../styles/AjoutIncident.css';
import { FaHeading, FaExclamationTriangle, FaAlignLeft, FaEnvelope, FaSave, FaTimes } from 'react-icons/fa';

// Fonction pour récupérer l'identifiant de session depuis sessionStorage
const getSessionId = () => sessionStorage.getItem('sessionId');

// Fonction pour récupérer une valeur du localStorage en utilisant une clé composite avec l'ID de session
const getItem = key => {
  const sid = getSessionId();
  return sid ? localStorage.getItem(`${key}_${sid}`) : null;
};

// Définition du composant fonctionnel AjoutIncident
const AjoutIncident = () => {
  // État pour stocker les données du nouvel incident
  const [nouvelIncident, setNouvelIncident] = useState({
    titre: "",
    description: "",
    gravite: "",
    email_responsable: "",
    categorie: ""
  });

  // État pour gérer les erreurs spécifiques à chaque champ
  const [errors, setErrors] = useState({
    titre: "",
    description: "",
    gravite: "",
    email_responsable: "",
    categorie: "",
    general: "",
  });

  // État pour gérer les messages de succès
  const [success, setSuccess] = useState(false);

  // État pour gérer l'état de chargement
  const [isLoading, setIsLoading] = useState(false);

  // Hook pour la navigation
  const navigate = useNavigate();

  // Hook useEffect pour contrôler l'accès
  useEffect(() => {
    const role = getItem('role');
    const statut = getItem('statut');
    const userId = getItem('userId');

    console.log('useEffect - Session ID:', getSessionId());
    console.log('useEffect - Role:', role);
    console.log('useEffect - Statut:', statut);
    console.log('useEffect - User ID:', userId);

    // Rediriger immédiatement si userId est absent
    if (!userId) {
      console.warn('useEffect - Aucun userId trouvé, redirection vers /login');
      setErrors(prev => ({
        ...prev,
        general: "Session invalide, veuillez vous reconnecter",
      }));
      navigate('/login');
      return;
    }

    // Redirige vers /login si l'utilisateur n'est pas employé ou administrateur
    if (!role || (role !== 'employe' && role !== 'administrateur')) {
      console.warn('useEffect - Accès non autorisé, redirection vers /login');
      navigate('/login');
      return;
    }
    // Redirige vers /login si le statut est "0"
    if (statut === "0") {
      console.warn('useEffect - Statut inactif, redirection vers /login');
      navigate('/login');
      return;
    }
  }, [navigate]);

  // Fonction pour gérer les changements dans les champs du formulaire
  const handleChange = e => {
    const { name, value } = e.target;
    setNouvelIncident(prev => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: "",
        general: "",
      }));
    }
  };

  // Fonction pour valider les champs du formulaire
  const validateForm = () => {
    const newErrors = {
      titre: "",
      description: "",
      gravite: "",
      email_responsable: "",
      categorie: "",
      general: "",
    };
    let isValid = true;

    // Validation du titre : ne doit pas être vide
    if (!nouvelIncident.titre.trim()) {
      newErrors.titre = "Le titre est obligatoire";
      isValid = false;
    }

    // Validation de la catégorie : ne doit pas être vide
    if (!nouvelIncident.categorie.trim()) {
      newErrors.categorie = "La catégorie est obligatoire";
      isValid = false;
    }

    // Validation de la description : ne doit pas être vide
    if (!nouvelIncident.description.trim()) {
      newErrors.description = "La description est obligatoire";
      isValid = false;
    }

    // Validation de la gravité : doit être sélectionnée
    if (!nouvelIncident.gravite) {
      newErrors.gravite = "Veuillez sélectionner une gravité";
      isValid = false;
    }

    // Validation de l'email : doit respecter le format d'une adresse email
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nouvelIncident.email_responsable)) {
      newErrors.email_responsable = "Veuillez entrer un email valide";
      isValid = false;
    }

    setErrors(newErrors);
    console.log('validateForm - Erreurs:', newErrors);
    console.log('validateForm - Formulaire valide:', isValid);
    return isValid;
  };

  // Fonction pour gérer la soumission du formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({ titre: "", description: "", gravite: "", email_responsable: "", categorie: "", general: "" });
  
    console.log('handleSubmit - Données envoyées:', JSON.stringify(nouvelIncident, null, 2));
  
    if (!validateForm()) {
      console.warn('handleSubmit - Échec de la validation du formulaire');
      setIsLoading(false);
      return;
    }
  
    try {
      const token = getItem('token');
      console.log('handleSubmit - Token:', token ? 'Présent' : 'Manquant');
      if (!token) {
        console.warn('handleSubmit - Token manquant');
        setErrors(prev => ({
          ...prev,
          general: "Session expirée, veuillez vous reconnecter",
        }));
        navigate('/login');
        return;
      }
  
      const response = await axios.post(
        "http://localhost:5000/api/incidents",
        nouvelIncident,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
  
      console.log('handleSubmit - Réponse API:', {
        status: response.status,
        data: response.data,
      });
  
      if (response.status === 201) {
        setSuccess(true);
        setTimeout(() => {
          navigate("/gestion-incidents");
        }, 1500);
      }
    } catch (error) {
      console.error('handleSubmit - Erreur complète:', {
        message: error.message,
        response: error.response ? error.response.data : null,
        status: error.response ? error.response.status : null,
      });
      if (error.response) {
        const { status, data } = error.response;
        setErrors(prev => ({
          ...prev,
          general: data.message || "Erreur lors de la création de l'incident",
        }));
      } else {
        setErrors(prev => ({
          ...prev,
          general: error.message || "Erreur réseau ou serveur indisponible",
        }));
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Rendu du composant
  return (
    <div className="incident-container">
      <Navbar />
      <div className="incident-form">
        <h2 className="incident-title">Ajouter un Incident</h2>

        {/* Affichage du message de succès */}
        {success ? (
          <div className="incident-success-message">
            <p>✅ Incident ajouté avec succès !</p>
            <p>Redirection vers la gestion des incidents...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            {/* Affichage des erreurs générales */}
            {errors.general && (
              <div className="incident-error-message">
                <strong>Erreur :</strong> {errors.general}
              </div>
            )}

            {/* Groupe de champs pour le titre et la gravité */}
            <div className="fieldGroup12">
              <div className="field12">
                <label className="incident-label">
                  <FaHeading className="icon" /> Titre*
                  {errors.titre && <span className="error-text"> - {errors.titre}</span>}
                </label>
                <input
                  type="text"
                  name="titre"
                  className={`register-input ${errors.titre ? 'input-error' : ''}`}
                  placeholder="Titre de l'incident"
                  value={nouvelIncident.titre}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="field12">
                <label className="incident-label">
                  Catégorie de l'incident*
                  {errors.categorie && <span className="error-text"> - {errors.categorie}</span>}
                </label>
                <input
                  type="text"
                  name="categorie"
                  className={`register-input ${errors.categorie ? 'input-error' : ''}`}
                  placeholder="Catégorie de l'incident"
                  value={nouvelIncident.categorie}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="field12">
                <label className="incident-label">
                  <FaExclamationTriangle className="icon" /> Gravité*
                  {errors.gravite && <span className="error-text"> - {errors.gravite}</span>}
                </label>
                <select
                  name="gravite"
                  className={`register-select ${errors.gravite ? 'input-error' : ''}`}
                  value={nouvelIncident.gravite}
                  onChange={handleChange}
                  required
                >
                  <option value="">Sélectionner...</option>
                  <option value="Faible">Faible</option>
                  <option value="Moyenne">Moyenne</option>
                  <option value="Élevée">Élevée</option>
                </select>
              </div>
            </div>

            {/* Champ pour la description */}
            <div className="field12">
              <label className="incident-label">
                <FaAlignLeft className="icon" /> Description*
                {errors.description && <span className="error-text"> - {errors.description}</span>}
              </label>
              <textarea
                name="description"
                className={`register-input incident-textarea ${errors.description ? 'input-error' : ''}`}
                placeholder="Description détaillée…"
                value={nouvelIncident.description}
                onChange={handleChange}
                required
              />
            </div>

            {/* Champ pour l'email du responsable */}
            <div className="field12">
              <label className="incident-label">
                <FaEnvelope className="icon" /> Email du responsable*
                {errors.email_responsable && <span className="error-text"> - {errors.email_responsable}</span>}
              </label>
              <input
                type="email"
                name="email_responsable"
                className={`register-input ${errors.email_responsable ? 'input-error' : ''}`}
                placeholder="email@exemple.com"
                value={nouvelIncident.email_responsable}
                onChange={handleChange}
                required
              />
            </div>

            {/* Boutons d'action */}
            <div className="incident-form-actions">
              <button
                type="submit"
                className="incident-submit-button"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="spinner"></span>
                    En cours...
                  </>
                ) : (
                  <>
                    <FaSave className="button-icon" /> Enregistrer l'incident
                  </>
                )}
              </button>
              <button
                type="button"
                className="incident-cancel-button"
                onClick={() => navigate('/gestion-incidents')}
              >
                <FaTimes className="button-icon" /> Annuler
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AjoutIncident;