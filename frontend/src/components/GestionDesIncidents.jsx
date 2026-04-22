import React, { useState, useEffect } from "react"; // Importation de React et des hooks useState et useEffect pour gérer l'état et les effets secondaires
import axios from "axios"; // Importation d'axios pour effectuer des requêtes HTTP vers l'API
import { useNavigate } from "react-router-dom"; // Importation du hook useNavigate pour gérer la navigation dans l'application
import Navbar from './Navbar'; // Importation du composant Navbar pour l'affichage de la barre de navigation
import '../styles/GestionDesIncidents.css'; // Importation des styles CSS pour la mise en forme de la page
import { FaHeading, FaExclamationTriangle, FaAlignLeft, FaEnvelope, FaSave, FaTimes, FaEdit, FaTrash, FaBell, FaPlus} from 'react-icons/fa'; // Importation des icônes de la bibliothèque react-icons pour les boutons et formulaires

// Fonction pour récupérer l'identifiant de session depuis sessionStorage
const getSessionId = () => sessionStorage.getItem('sessionId');

// Fonction pour récupérer un élément du localStorage avec un préfixe basé sur l'identifiant de session
const getItem = key => {
  const sid = getSessionId(); // Récupère l'identifiant de session
  return sid ? localStorage.getItem(`${key}_${sid}`) : null; // Retourne la valeur associée à la clé avec le préfixe de session
};

// Configuration de l'instance axios avec l'URL de base de l'API
const api = axios.create({
  baseURL: 'http://localhost:5000/api', // Définit l'URL de base pour toutes les requêtes API
});

// Intercepteur pour ajouter le token d'authentification à chaque requête
api.interceptors.request.use((config) => {
  const token = getItem('token'); // Récupère le token depuis le localStorage
  if (token) {
    config.headers.Authorization = `Bearer ${token}`; // Ajoute le token dans l'en-tête Authorization
  }
  return config; // Retourne la configuration modifiée
});

// Composant principal pour la gestion des incidents
const GestionDesIncidents = () => {
  const [incidents, setIncidents] = useState([]); // État pour stocker la liste des incidents récupérés
  const [incidentAModifier, setIncidentAModifier] = useState(null); // État pour stocker l'incident en cours de modification
  const [newIncident, setNewIncident] = useState({ // État pour les données du nouvel incident ou de l'incident à modifier
    titre: "", // Champ pour le titre de l'incident
    description: "", // Champ pour la description de l'incident
    gravite: "", // Champ pour la gravité, vide par défaut pour forcer une sélection
    email_responsable: "", // Champ pour l'email du responsable
  });
  const [errors, setErrors] = useState({ // État pour gérer les erreurs de validation du formulaire
    titre: "", // Erreur pour le champ titre
    description: "", // Erreur pour le champ description
    gravite: "", // Erreur pour le champ gravité
    email_responsable: "", // Erreur pour le champ email
    general: "", // Erreur générale pour les messages serveur
  });
  const [confirmationMessage, setConfirmationMessage] = useState(""); // État pour le message de confirmation après une action
  const [showConfirmation, setShowConfirmation] = useState(false); // État pour afficher/masquer la popup de confirmation
  const [searchQuery, setSearchQuery] = useState(""); // État pour la requête de recherche dans la liste des incidents
  const [showSaveConfirmation, setShowSaveConfirmation] = useState(false); // État pour afficher la popup de confirmation d'enregistrement
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false); // État pour afficher la popup de confirmation de suppression
  const [showSignalConfirmation, setShowSignalConfirmation] = useState(false); // État pour afficher la popup de confirmation de signalement
  const [currentIncidentId, setCurrentIncidentId] = useState(null); // État pour stocker l'ID de l'incident en cours de suppression ou signalement
  const [isLoading, setIsLoading] = useState(false); // État pour indiquer si une requête est en cours
  const navigate = useNavigate(); // Hook pour gérer la navigation dans l'application

  // Effet pour vérifier les autorisations et récupérer les incidents au chargement
  useEffect(() => {
    const role = getItem('role'); // Récupère le rôle de l'utilisateur
    const statut = getItem('statut'); // Récupère le statut de l'utilisateur
    
    if (!role || (role !== 'employe' && role !== 'administrateur')) { // Vérifie si l'utilisateur a un rôle autorisé
      navigate('/home'); // Redirige vers la page d'accueil si non autorisé
    }

    if (statut === "0") { // Vérifie si le compte est en attente
      navigate('/en-attente'); // Redirige vers la page d'attente
    } else {
      fetchIncidents(); // Récupère la liste des incidents si l'utilisateur est autorisé
    }
  }, [navigate]); // Dépendance sur navigate pour éviter les re-renders inutiles

  // Fonction pour récupérer les incidents depuis l'API
  const fetchIncidents = async () => {
    try {
      const response = await api.get('/incidents'); // Envoie une requête GET pour récupérer les incidents
      setIncidents(response.data); // Met à jour l'état avec les incidents reçus
    } catch (error) {
      console.error('Erreur lors de la récupération des incidents:', error); // Affiche l'erreur dans la console
      setErrors(prev => ({ ...prev, general: "Erreur lors de la récupération des incidents." })); // Met à jour l'état des erreurs
    }
  };

  // Gestionnaire pour la saisie dans la barre de recherche
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value); // Met à jour la requête de recherche avec la valeur saisie
  };

  // Filtrage des incidents en fonction de la recherche
  const filteredIncidents = incidents.filter((incident) =>
    incident.titre && incident.titre.toLowerCase().includes(searchQuery.toLowerCase()) // Filtre les incidents par titre
  );

  // Gestionnaire pour les changements dans les champs du formulaire
  const handleInputChange = (e) => {
    const { name, value } = e.target; // Récupère le nom et la valeur du champ modifié
    setNewIncident({ ...newIncident, [name]: value }); // Met à jour l'état du nouvel incident
    if (errors[name]) { // Si une erreur existe pour ce champ
      setErrors(prev => ({ ...prev, [name]: "", general: "" })); // Réinitialise l'erreur associée
    }
  };

  // Fonction de validation du formulaire
  const validateForm = () => {
    const newErrors = { // Initialise un objet pour les nouvelles erreurs
      titre: "", // Erreur pour le titre
      description: "", // Erreur pour la description
      gravite: "", // Erreur pour la gravité
      email_responsable: "", // Erreur pour l'email
      general: "", // Erreur générale
    };
    let isValid = true; // Indicateur de validité du formulaire

    // Validation du titre : ne doit pas être vide
    if (!newIncident.titre.trim()) {
      newErrors.titre = "Le titre est obligatoire"; // Définit l'erreur pour le titre
      isValid = false; // Marque le formulaire comme invalide
    }

    // Validation de la description : ne doit pas être vide
    if (!newIncident.description.trim()) {
      newErrors.description = "La description est obligatoire"; // Définit l'erreur pour la description
      isValid = false; // Marque le formulaire comme invalide
    }

    // Validation de la gravité : doit être sélectionnée
    if (!newIncident.gravite) {
      newErrors.gravite = "Veuillez sélectionner une gravité"; // Définit l'erreur pour la gravité
      isValid = false; // Marque le formulaire comme invalide
    }

    // Validation de l'email : doit respecter le format d'une adresse email
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newIncident.email_responsable)) {
      newErrors.email_responsable = "Veuillez entrer un email valide"; // Définit l'erreur pour l'email
      isValid = false; // Marque le formulaire comme invalide
    }

    setErrors(newErrors); // Met à jour l'état des erreurs
    return isValid; // Retourne l'état de validité du formulaire
  };

  // Gestionnaire pour soumettre le formulaire (ajout ou modification)
  const handleSubmit = async (e) => {
    e.preventDefault(); // Empêche le rechargement de la page
    setIsLoading(true); // Active l'état de chargement
    setErrors({ titre: "", description: "", gravite: "", email_responsable: "", general: "" }); // Réinitialise les erreurs

    if (!validateForm()) { // Vérifie la validité du formulaire
      setShowSaveConfirmation(false); // Masque la popup de confirmation en cas d'erreur
      setIsLoading(false); // Désactive l'état de chargement
      return; // Arrête l'exécution
    }

    try {
      const gravite = newIncident.gravite.toLowerCase(); // Convertit la gravité en minuscules
      let response; // Variable pour stocker la réponse de l'API

      if (incidentAModifier) { // Si un incident est en cours de modification
        // Vérifie si le titre existe déjà (sauf pour l'incident modifié)
        
    
        // Envoie une requête PUT pour modifier l'incident
        response = await api.put(`/incidents/${incidentAModifier.id}`, {
          titre: newIncident.titre, // Titre mis à jour
          description: newIncident.description, // Description mise à jour
          gravite: gravite, // Gravité mise à jour
          email_responsable: newIncident.email_responsable, // Email mis à jour
        });
        setConfirmationMessage("Incident modifié avec succès !"); // Définit le message de confirmation
      } else {
        // Envoie une requête POST pour créer un nouvel incident
        response = await api.post("/incidents", {
          titre: newIncident.titre, // Titre du nouvel incident
          description: newIncident.description, // Description du nouvel incident
          gravite: gravite, // Gravité du nouvel incident
          email_responsable: newIncident.email_responsable, // Email du nouvel incident
        });
        setConfirmationMessage("Incident ajouté avec succès !"); // Définit le message de confirmation
      }

      setShowSaveConfirmation(false); // Masque la popup de confirmation
      setShowConfirmation(true); // Affiche le message de confirmation
      setTimeout(() => setShowConfirmation(false), 1500); // Masque le message après 1,5 seconde
      fetchIncidents(); // Rafraîchit la liste des incidents
      resetForm(); // Réinitialise le formulaire

    } catch (error) { // Gestion des erreurs serveur
      setShowSaveConfirmation(false); // Masque la popup de confirmation
      console.error("Erreur lors de la création/modification de l'incident:", error); // Affiche l'erreur dans la console
      if (error.response?.status === 400) { // Erreur de données invalides
        setErrors(prev => ({ ...prev, general: error.response.data.message || "Erreur : Données invalides" }));
      
     
      } else { // Autre erreur
        setErrors(prev => ({ ...prev, general: "Erreur de connexion au serveur" }));
      }
    } finally {
      setIsLoading(false); // Désactive l'état de chargement
    }
  };

  // Gestionnaire pour initialiser la modification d'un incident
  const handleEdit = (incident) => {
    setIncidentAModifier(incident); // Définit l'incident à modifier
    setNewIncident({ // Pré-remplit le formulaire avec les données de l'incident
      titre: incident.titre, // Titre de l'incident
      description: incident.description, // Description de l'incident
      gravite: incident.gravite.charAt(0).toUpperCase() + incident.gravite.slice(1), // Capitalise la gravité
      email_responsable: incident.email_responsable, // Email du responsable
      categorie: incident.categorie,
      cree_par: incident.cree_par,
    });
  };

  // Gestionnaire pour supprimer un incident
  const handleDelete = async () => {
    try {
      await api.delete(`/incidents/${currentIncidentId}`); // Envoie une requête DELETE pour supprimer l'incident
      setConfirmationMessage("Incident supprimé avec succès !"); // Définit le message de confirmation
      setShowDeleteConfirmation(false); // Masque la popup de confirmation
      setShowConfirmation(true); // Affiche le message de confirmation
      setTimeout(() => setShowConfirmation(false), 1500); // Masque le message après 1,5 seconde
      fetchIncidents(); // Rafraîchit la liste des incidents
    } catch (error) {
      console.error("Erreur lors de la suppression de l'incident:", error); // Affiche l'erreur dans la console
      setErrors(prev => ({ ...prev, general: "Impossible de supprimer l'incident." })); // Met à jour l'état des erreurs
    }
  };

  // Gestionnaire pour signaler un incident
  const handleSignal = async () => {
    try {
      const response = await api.post(`/incidents/${currentIncidentId}/signal`); // Envoie une requête POST pour signaler l'incident
      setConfirmationMessage(response.data.message || "Email de signalement envoyé avec succès"); // Définit le message de confirmation
      setShowSignalConfirmation(false); // Masque la popup de confirmation
      setShowConfirmation(true); // Affiche le message de confirmation
      setTimeout(() => setShowConfirmation(false), 1500); // Masque le message après 1,5 seconde
    } catch (error) {
      console.error('Erreur lors de l\'envoi de l\'email de signalement :', error); // Affiche l'erreur dans la console
      setErrors(prev => ({ ...prev, general: "Erreur lors de l'envoi de l'email de signalement." })); // Met à jour l'état des erreurs
    }
  };

  // Fonction pour réinitialiser le formulaire
  const resetForm = () => {
    setNewIncident({ // Réinitialise les champs du formulaire
      titre: "", // Vide le titre
      description: "", // Vide la description
      gravite: "", // Vide la gravité
      email_responsable: "", // Vide l'email
      categorie:"",
      cree_par:"",
    });
    setIncidentAModifier(null); // Réinitialise l'incident en cours de modification
    setErrors({ titre: "", description: "", gravite: "", email_responsable: "", categorie: "", cree_par: "", general: "" }); // Réinitialise les erreurs
  };

  // Rendu du composant
  return (
    <div className="Container-Incidents"> 
      <Navbar /> 
      
      <div className="scrollable-content">
        {/* Bouton pour ajouter un nouvel incident - masqué en mode modification */}
        {!incidentAModifier && (
          <button 
            onClick={() => navigate("/ajout-incident")} // Redirige vers la page d'ajout d'incident
            className="button button-ajouter" // Classe CSS pour le style
          >
            <FaPlus className="button-icon" /> Ajouter Incident 
          </button>
        )}

        {/* Affichage du message de confirmation */}
        {showConfirmation && (
          <div className="account-confirmation">
            <div className="confirmation-content"> 
              <p>{confirmationMessage}</p> 
            </div>
          </div>
        )}

        {/* Formulaire pour modifier un incident */}
        {incidentAModifier && (
          <form onSubmit={handleSubmit} className="form45"> 
            <h2 className="form-title">Modifier Un Incident</h2> 
            {errors.general && (
              <div className="error">{errors.general}</div> // Affiche l'erreur générale si présente
            )}
            <div className="fieldGroup12"> 
              <div className="field12"> 
                <label className="labell"> 
                  <FaHeading className="icon" /> Titre* 
                  {errors.titre && <span className="error-text"> - {errors.titre}</span>} 
                </label>
                <input
                  type="text" // Champ de texte pour le titre
                  name="titre" // Nom du champ
                  value={newIncident.titre} // Valeur du champ
                  onChange={handleInputChange} // Gestionnaire des changements
                  className={`register-input ${errors.titre ? 'input-error' : ''}`} // Classe CSS avec gestion des erreurs
                  required // Champ obligatoire
                />
              </div>
              <div className="field12"> 
                <label className="labell">
                  <FaExclamationTriangle className="icon" /> Gravité* 
                  {errors.gravite && <span className="error-text"> - {errors.gravite}</span>}
                </label>
                <select
                  name="gravite" // Nom du champ
                  value={newIncident.gravite} // Valeur du champ
                  onChange={handleInputChange} // Gestionnaire des changements
                  className={`register-select ${errors.gravite ? 'input-error' : ''}`} // Classe CSS avec gestion des erreurs
                  required // Champ obligatoire
                >
                  <option value="">Sélectionner...</option> 
                  <option value="Faible">Faible</option> 
                  <option value="Moyenne">Moyenne</option> 
                  <option value="Élevée">Élevée</option> 
                </select>
              </div>
            </div>

            <div className="field12"> 
              <label className="labell"> 
                <FaAlignLeft className="icon" /> Description* 
                {errors.description && <span className="error-text"> - {errors.description}</span>} 
              </label>
              <textarea
                name="description" // Nom du champ
                value={newIncident.description} // Valeur du champ
                onChange={handleInputChange} // Gestionnaire des changements
                className={`register-input ${errors.description ? 'input-error' : ''}`} // Classe CSS avec gestion des erreurs
                required // Champ obligatoire
              />
            </div>
            <div className="field12"> 
              <label className="labell"> 
                <FaEnvelope className="icon" /> Email du responsable* 
                {errors.email_responsable && <span className="error-text"> - {errors.email_responsable}</span>} 
              </label>
              <input
                type="email" // Champ de type email
                name="email_responsable" // Nom du champ
                value={newIncident.email_responsable} // Valeur du champ
                onChange={handleInputChange} // Gestionnaire des changements
                className={`register-input ${errors.email_responsable ? 'input-error' : ''}`} // Classe CSS avec gestion des erreurs
                required // Champ obligatoire
                disabled={!!incidentAModifier} // Désactivé en mode modification
              />
            </div>

            <div className="form-actions"> 
              <button 
                type="button" // Bouton de type button pour éviter la soumission directe
                onClick={() => setShowSaveConfirmation(true)} // Ouvre la popup de confirmation
                className="buttonModification" // Classe CSS pour le style
                disabled={isLoading} // Désactivé pendant le chargement
              >
                {isLoading ? ( // Affiche un spinner si en chargement
                  <>
                    <span className="spinner"></span>
                    En cours... 
                  </>
                ) : (
                  <>
                    <FaSave className="button-icon" /> Enregistrer 
                  </>
                )}
              </button>
              <button 
                type="button" // Bouton de type button
                onClick={resetForm} // Réinitialise le formulaire
                className="buttonAnnulers" // Classe CSS pour le style
              >
                <FaTimes className="button-icon" /> Annuler 
              </button>
            </div>

            {/* Popup de confirmation pour l'enregistrement */}
            {showSaveConfirmation && (
              <div className="confirmation-dialog-overlay"> 
                <div className="confirmation-dialog"> 
                  <h3>Confirmation</h3> 
                  <p>Êtes-vous sûr de vouloir modifier cet incident ?</p>
                  <div className="confirmation-dialog-actions"> 
                    <button 
                      className="confirmation-btn confirmation-btn--confirm" // Bouton de confirmation
                      onClick={handleSubmit} // Soumet le formulaire
                      disabled={isLoading} // Désactivé pendant le chargement
                    >
                      Oui, confirmer 
                    </button>
                    <button 
                      className="confirmation-btn confirmation-btn--cancel" // Bouton d'annulation
                      onClick={() => setShowSaveConfirmation(false)} // Ferme la popup
                    >
                      Annuler 
                    </button>
                  </div>
                </div>
              </div>
            )}
          </form>
        )}

        {/* Barre de recherche - masquée en mode modification */}
        {!incidentAModifier && (
          <div className="searchContainer-incident"> 
            <input
              type="text" // Champ de texte pour la recherche
              value={searchQuery} // Valeur de la recherche
              onChange={handleSearchChange} // Gestionnaire des changements
              className="searchInput" // Classe CSS pour le style
              placeholder="Rechercher un incident par titre" // Texte indicatif
            />
          </div>
        )}

        {/* Tableau des incidents - masqué en mode modification */}
        {!incidentAModifier && (
          <div className="table-container-wrapper"> 
            <table className="table"> 
              <thead>
                <tr>
                  <th className="th">Titre</th> 
                  <th className="th">Description</th> 
                  <th className="th">Gravité</th> 
                  <th className="th">Email du responsable</th> 
                  <th className="th">Actions</th> 
                </tr>
              </thead>
              <tbody>
                {filteredIncidents.length > 0 ? ( // Vérifie s'il y a des incidents à afficher
                  filteredIncidents.map((incident) => { // Parcourt les incidents filtrés
                    const role = getItem('role'); // Récupère le rôle de l'utilisateur
                    const isAdmin = role === 'administrateur'; // Vérifie si l'utilisateur est administrateur
                    
                    return (
                      <tr key={incident.id}> 
                        <td className="td">{incident.titre}</td> 
                        <td className="td">{incident.description}</td> 
                        <td className={`td gravite-${incident.gravite.toLowerCase()}`}> 
                          {incident.gravite} 
                        </td>
                        <td className="td">{incident.email_responsable}</td> 
                        <td className="td actions"> 
                          <button
                            onClick={() => { // Bouton pour signaler l'incident
                              setCurrentIncidentId(incident.id); // Définit l'ID de l'incident
                              setShowSignalConfirmation(true); // Ouvre la popup de confirmation
                            }}
                            className="button-accepter" // Classe CSS pour le style
                          >
                            <FaBell className="button-icon" /> Signaler 
                          </button>
                          <button
                            onClick={() => handleEdit(incident)} // Bouton pour modifier l'incident
                            className="button--modifier" // Classe CSS pour le style
                          >
                            <FaEdit className="button-icon" /> Modifier 
                          </button>
                          {isAdmin && ( // Affiche le bouton de suppression uniquement pour les administrateurs
                            <button
                              onClick={() => { // Bouton pour supprimer l'incident
                                setCurrentIncidentId(incident.id); // Définit l'ID de l'incident
                                setShowDeleteConfirmation(true); // Ouvre la popup de confirmation
                              }}
                              className="button-supprimer" // Classe CSS pour le style
                            >
                              <FaTrash className="button-icon" /> Supprimer
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : ( // Cas où aucun incident n'est trouvé
                  <tr>
                    <td colSpan="5" className="td no-incidents"> 
                      {searchQuery ? "Aucun incident trouvé pour cette recherche" : "Aucun incident à afficher"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Popup de confirmation pour la suppression */}
        {showDeleteConfirmation && (
          <div className="confirmation-dialog-overlay"> 
            <div className="confirmation-dialog"> 
              <h3>Confirmation</h3> 
              <p>Êtes-vous sûr de vouloir supprimer cet incident ?</p> 
              <div className="confirmation-dialog-actions"> 
                <button 
                  className="confirmation-btn confirmation-btn--confirm" // Bouton de confirmation
                  onClick={handleDelete} // Supprime l'incident
                >
                  Oui, supprimer 
                </button>
                <button 
                  className="confirmation-btn confirmation-btn--cancel" // Bouton d'annulation
                  onClick={() => setShowDeleteConfirmation(false)} // Ferme la popup
                >
                  Annuler 
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Popup de confirmation pour le signalement */}
        {showSignalConfirmation && (
          <div className="confirmation-dialog-overlay">
            <div className="confirmation-dialog"> 
              <h3>Confirmation</h3>
              <p>Êtes-vous sûr de vouloir signaler cet incident ?</p> 
              <div className="confirmation-dialog-actions"> 
                <button 
                  className="confirmation-btn confirmation-btn--confirm" // Bouton de confirmation
                  onClick={handleSignal} // Signale l'incident
                >
                  Oui, signaler
                </button>
                <button 
                  className="confirmation-btn confirmation-btn--cancel" // Bouton d'annulation
                  onClick={() => setShowSignalConfirmation(false)} // Ferme la popup
                >
                  Annuler 
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Exportation du composant pour utilisation ailleurs
export default GestionDesIncidents;