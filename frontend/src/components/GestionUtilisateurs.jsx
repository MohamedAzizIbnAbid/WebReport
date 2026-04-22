// Importation des modules nécessaires
import React, { useState, useEffect } from "react"; // Importe React et les hooks useState, useEffect
import axios from "axios"; // Importe Axios pour les requêtes HTTP
import { useNavigate } from "react-router-dom"; // Importe useNavigate pour la navigation programmatique
import Navbar from './Navbar'; // Importe le composant Navbar
import '../styles/GestionUtilisateurs.css'; // Importe les styles CSS pour ce composant
import { FaUserEdit, FaEnvelope, FaSave, FaTimes, FaIdCard, FaUserCog, FaBuilding, FaUserPlus, FaCheck, FaBan, FaTrash, FaEdit } from 'react-icons/fa'; // Importe les icônes de react-icons

// Fonction utilitaire pour récupérer l'identifiant de session
const getSessionId = () => sessionStorage.getItem('sessionId'); // Récupère l'identifiant de session depuis sessionStorage

// Fonction utilitaire pour récupérer un élément du localStorage
const getItem = key => {
  const sid = getSessionId(); // Récupère l'ID de session
  return sid ? localStorage.getItem(`${key}_${sid}`) : null; // Retourne l'élément du localStorage avec la clé combinée à l'ID de session
};

// Configuration de l'instance Axios
const api = axios.create({
  baseURL: 'http://localhost:5000/api', // Définit l'URL de base pour toutes les requêtes Axios
});

// Intercepteur pour ajouter le token JWT
api.interceptors.request.use((config) => {
  const token = getItem('token'); // Récupère le token JWT depuis le localStorage
  if (token) {
    config.headers.Authorization = `Bearer ${token}`; // Ajoute le token dans l'en-tête Authorization si présent
  }
  return config; // Retourne la configuration modifiée
});

// Composant principal
const GestionUtilisateurs = () => {
  // Déclaration des états (states) avec useState
  const [utilisateurs, setUtilisateurs] = useState([]); // Stocke la liste des utilisateurs
  const [utilisateurAModifier, setUtilisateurAModifier] = useState(null); // Stocke l'utilisateur en cours de modification
  const [nouvelUtilisateur, setNouvelUtilisateur] = useState({
    matricule: "",
    nom_utilisateur: "",
    email: "",
    role: "",
    site: "",
  }); // Stocke les données du formulaire pour un nouvel utilisateur ou une modification
  const [errors, setErrors] = useState({
    matricule: "",
    nom_utilisateur: "",
    email: "",
    role: "",
    site: "",
    general: "",
  }); // Stocke les messages d'erreur pour le formulaire
  const [confirmationMessage, setConfirmationMessage] = useState(""); // Stocke les messages de confirmation
  const [showConfirmation, setShowConfirmation] = useState(false); // Contrôle l'affichage des messages de confirmation
  const [loading, setLoading] = useState(true); // Indique si les données sont en cours de chargement
  const [searchTerm, setSearchTerm] = useState(""); // Stocke le terme de recherche pour filtrer les utilisateurs
  const [showSaveConfirmation, setShowSaveConfirmation] = useState(false); // Contrôle l'affichage de la confirmation d'enregistrement
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false); // Contrôle l'affichage de la confirmation de suppression
  const [showActivateConfirmation, setShowActivateConfirmation] = useState(false); // Contrôle l'affichage de la confirmation d'activation
  const [showDeactivateConfirmation, setShowDeactivateConfirmation] = useState(false); // Contrôle l'affichage de la confirmation de désactivation
  const [currentUserId, setCurrentUserId] = useState(null); // Stocke l'ID de l'utilisateur en cours de traitement
  const [deactivateReason, setDeactivateReason] = useState(""); // Stocke la raison de désactivation
  const navigate = useNavigate(); // Hook pour gérer la navigation programmatique

  // Vérification de l'authentification et chargement des utilisateurs
  useEffect(() => {
    const token = getItem('token'); // Récupère le token
    const role = getItem('role'); // Récupère le rôle de l'utilisateur
    const statut = getItem('statut'); // Récupère le statut de l'utilisateur

    if (!token || role !== 'administrateur') {
      navigate('/login'); // Redirige vers la page de connexion si non authentifié ou non administrateur
    }

    if (statut === "0") {
      navigate('/login'); // Redirige si le compte est en attente
    } else {
      fetchUtilisateurs(); // Charge les utilisateurs si authentifié
    }
  }, [navigate]); // Dépendance sur navigate pour éviter les re-rendus inutiles

  // Récupérer les utilisateurs
  const fetchUtilisateurs = async () => {
    try {
      const response = await api.get("/utilisateurs"); // Requête GET pour récupérer la liste des utilisateurs
      const sortedUsers = response.data.sort((a, b) => new Date(b.date_creation) - new Date(a.date_creation)); // Trie les utilisateurs par date de création (du plus récent au plus ancien)
      setUtilisateurs(sortedUsers); // Met à jour l'état avec les utilisateurs triés
    } catch (error) {
      console.error("Erreur lors de la récupération des utilisateurs :", error); // Affiche l'erreur en console
      setErrors(prev => ({ ...prev, general: "Erreur lors de la récupération des utilisateurs." })); // Met à jour les erreurs
    } finally {
      setLoading(false); // Désactive l'état de chargement
    }
  };

  // Activer un compte
  const handleActivate = async () => {
    try {
      const response = await api.put(`/utilisateurs/activate/${currentUserId}`); // Requête PUT pour activer un utilisateur
      if (response.data.success) {
        setConfirmationMessage(
          response.data.emailSent
            ? "Compte activé avec succès et email envoyé !"
            : "Compte activé avec succès, mais l'email n'a pas pu être envoyé."
        ); // Définit le message de confirmation selon l'envoi de l'email
        fetchUtilisateurs(); // Rafraîchit la liste des utilisateurs
        console.log(
          response.data.emailSent
            ? "Email d'activation envoyé avec succès"
            : "Email d'activation non envoyé"
        ); // Log l'état de l'envoi de l'email
      } else {
        setErrors(prev => ({ ...prev, general: response.data.message || "Erreur lors de l'activation" })); // Gère les erreurs
      }
      setShowActivateConfirmation(false); // Ferme la boîte de confirmation
      setShowConfirmation(true); // Affiche le message de confirmation
      setTimeout(() => setShowConfirmation(false), 1500); // Ferme le message après 1,5 seconde
    } catch (error) {
      console.error("Erreur complète d'activation:", {
        error: error.response?.data || error.message,
        stack: error.stack
      }); // Log l'erreur détaillée
      setErrors(prev => ({ ...prev, general: error.response?.data?.message || "Erreur lors de l'activation" })); // Met à jour les erreurs
    }
  };

  // Désactiver un compte
  const handleDeactivate = async () => {
    if (!deactivateReason) {
      setErrors(prev => ({ ...prev, general: "Veuillez saisir une raison de désactivation" })); // Vérifie si une raison est saisie
      return;
    }

    try {
      const response = await api.put(`/utilisateurs/deactivate/${currentUserId}`, {
        reason: deactivateReason
      }); // Requête PUT pour désactiver un utilisateur avec la raison
      if (response.data.success) {
        setConfirmationMessage(
          response.data.emailSent
            ? "Compte désactivé avec succès et email envoyé !"
            : "Compte désactivé avec succès, mais l'email n'a pas pu être envoyé."
        ); // Définit le message de confirmation selon l'envoi de l'email
        setDeactivateReason(""); // Réinitialise la raison
        fetchUtilisateurs(); // Rafraîchit la liste
        console.log(
          response.data.emailSent
            ? "Email de désactivation envoyé avec succès"
            : "Email de désactivation non envoyé"
        ); // Log l'état de l'envoi de l'email
      } else {
        setErrors(prev => ({ ...prev, general: response.data.message || "Erreur lors de la désactivation" })); // Gère les erreurs
      }
      setShowDeactivateConfirmation(false); // Ferme la boîte de confirmation
      setShowConfirmation(true); // Affiche le message de confirmation
      setTimeout(() => setShowConfirmation(false), 1500); // Ferme le message après 1,5 seconde
    } catch (error) {
      console.error("Erreur complète de désactivation:", {
        error: error.response?.data || error.message,
        stack: error.stack
      }); // Log l'erreur détaillée
      setErrors(prev => ({ ...prev, general: error.response?.data?.message || "Erreur lors de la désactivation" })); // Met à jour les erreurs
    }
  };

  // Gérer les changements dans les champs du formulaire
  const handleChange = (e) => {
    const { name, value } = e.target; // Récupère le nom et la valeur du champ modifié
    setNouvelUtilisateur({ ...nouvelUtilisateur, [name]: value }); // Met à jour l'état du formulaire
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: "", general: "" })); // Efface les erreurs associées au champ modifié
    }
  };

  // Valider le formulaire
  const validateForm = () => {
    const newErrors = {
      matricule: "",
      nom_utilisateur: "",
      email: "",
      role: "",
      site: "",
      general: "",
    }; // Initialisation des erreurs
    let isValid = true; // Indicateur de validité du formulaire

    if (!nouvelUtilisateur.matricule.trim()) {
      newErrors.matricule = "Le matricule est obligatoire"; // Vérifie que le matricule est rempli
      isValid = false;
    }

    if (!nouvelUtilisateur.nom_utilisateur.trim()) {
      newErrors.nom_utilisateur = "Le nom d'utilisateur est obligatoire"; // Vérifie que le nom est rempli
      isValid = false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nouvelUtilisateur.email)) {
      newErrors.email = "Veuillez entrer un email valide"; // Vérifie la validité de l'email
      isValid = false;
    }

    if (!nouvelUtilisateur.role) {
      newErrors.role = "Veuillez sélectionner un rôle"; // Vérifie que le rôle est sélectionné
      isValid = false;
    }

    if (!nouvelUtilisateur.site) {
      newErrors.site = "Veuillez sélectionner un site"; // Vérifie que le site est sélectionné
      isValid = false;
    }

    setErrors(newErrors); // Met à jour les erreurs
    return isValid; // Retourne la validité du formulaire
  };

  // Soumettre les modifications
  const handleSubmit = async (e) => {
    e.preventDefault(); // Empêche le rechargement de la page
    setErrors({ matricule: "", nom_utilisateur: "", email: "", role: "", site: "", general: "" }); // Réinitialise les erreurs

    if (!validateForm()) {
      setShowSaveConfirmation(false); // Ferme la boîte de confirmation si le formulaire est invalide
      return;
    }

    try {
      const dataToSend = {
        matricule: nouvelUtilisateur.matricule,
        nom_utilisateur: nouvelUtilisateur.nom_utilisateur,
        email: nouvelUtilisateur.email,
        role: nouvelUtilisateur.role,
        site: nouvelUtilisateur.site,
      }; // Prépare les données à envoyer

      await api.put(`/utilisateurs/${utilisateurAModifier.id}`, dataToSend); // Requête PUT pour modifier l'utilisateur
      setConfirmationMessage("Utilisateur modifié avec succès !"); // Définit le message de confirmation
      setShowSaveConfirmation(false); // Ferme la boîte de confirmation
      setShowConfirmation(true); // Affiche le message de confirmation
      setTimeout(() => setShowConfirmation(false), 1500); // Ferme le message après 1,5 seconde
      fetchUtilisateurs(); // Rafraîchit la liste
      resetForm(); // Réinitialise le formulaire
    } catch (error) {
      console.error("Erreur lors de l'enregistrement :", error); // Log l'erreur
      setErrors(prev => ({ ...prev, general: error.response?.data?.message || "Erreur lors de l'enregistrement." })); // Met à jour les erreurs
    }
    setShowSaveConfirmation(false); // Ferme la boîte de confirmation
  };

  // Supprimer un utilisateur
  const handleDelete = async () => {
    try {
      await api.delete(`/utilisateurs/${currentUserId}`); // Requête DELETE pour supprimer l'utilisateur
      setConfirmationMessage("Utilisateur supprimé avec succès !"); // Définit le message de confirmation
      setShowDeleteConfirmation(false); // Ferme la boîte de confirmation
      setShowConfirmation(true); // Affiche le message de confirmation
      setTimeout(() => setShowConfirmation(false), 1500); // Ferme le message après 1,5 seconde
      fetchUtilisateurs(); // Rafraîchit la liste
    } catch (error) {
      console.error("Erreur lors de la suppression :", error); // Log l'erreur
      setErrors(prev => ({ ...prev, general: "Impossible de supprimer l'utilisateur." })); // Met à jour les erreurs
    }
  };

  // Préparer la modification
  const handleEdit = (utilisateur) => {
    setUtilisateurAModifier(utilisateur); // Définit l'utilisateur à modifier
    setNouvelUtilisateur({
      matricule: utilisateur.matricule,
      nom_utilisateur: utilisateur.nom_utilisateur,
      email: utilisateur.email,
      role: utilisateur.role,
      site: utilisateur.site,
    }); // Préremplit le formulaire avec les données de l'utilisateur
    setErrors({ matricule: "", nom_utilisateur: "", email: "", role: "", site: "", general: "" }); // Réinitialise les erreurs
  };

  // Réinitialiser le formulaire
  const resetForm = () => {
    setNouvelUtilisateur({
      matricule: "",
      nom_utilisateur: "",
      email: "",
      role: "",
      site: "",
    }); // Réinitialise les champs du formulaire
    setUtilisateurAModifier(null); // Supprime l'utilisateur en cours de modification
    setErrors({ matricule: "", nom_utilisateur: "", email: "", role: "", site: "", general: "" }); // Réinitialise les erreurs
  };

  // Formatter les rôles
  const formatRole = (role) => {
    switch (role) {
      case 'administrateur':
        return 'Administrateur'; // Convertit le rôle en texte lisible
      case 'employe':
        return 'Employé';
      default:
        return role;
    }
  };

  // Filtrer les utilisateurs par nom d'utilisateur, email 
  const filteredUtilisateurs = utilisateurs.filter(utilisateur =>
    utilisateur.nom_utilisateur.toLowerCase().includes(searchTerm.toLowerCase()) ||
    utilisateur.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    utilisateur.matricule.toLowerCase().includes(searchTerm.toLowerCase())
  ); 

  // Rendu JSX
  return (
    <div className="container-Utilisateurs"> {/* Conteneur principal */}
      <Navbar /> {/* Affiche la barre de navigation */}
      
      {showConfirmation && (
        <div className="account-confirmation"> {/* Affiche un message de confirmation si nécessaire */}
          <div className="confirmation-content">
            <p>{confirmationMessage}</p>
          </div>
        </div>
      )}

      {utilisateurAModifier ? ( // Si un utilisateur est en cours de modification
        <form onSubmit={handleSubmit} className="form"> {/* Formulaire de modification */}
          <h2 className="form-title">Modifier Un utilisateur</h2>
          {errors.general && (
            <div className="error">{errors.general}</div> // Affiche les erreurs générales
          )}
          <div className="fieldGroup--">
            <div className="field">
              <label className="label-matricule">
                <FaIdCard className="icon" /> Matricule* {/* Champ matricule */}
                {errors.matricule && <span className="error-text"> - {errors.matricule}</span>}
              </label>
              <input
                type="text"
                name="matricule"
                value={nouvelUtilisateur.matricule}
                onChange={handleChange}
                className={`input-matricule ${errors.matricule ? 'input-error' : ''}`}
                required
              />
            </div>
            <div className="field">
              <label className="label-nom">
                <FaUserEdit className="icon" /> Nom d'utilisateur* {/* Champ nom d'utilisateur */}
                {errors.nom_utilisateur && <span className="error-text"> - {errors.nom_utilisateur}</span>}
              </label>
              <input
                type="text"
                name="nom_utilisateur"
                value={nouvelUtilisateur.nom_utilisateur}
                onChange={handleChange}
                className={`input-nom-utilisateur ${errors.nom_utilisateur ? 'input-error' : ''}`}
                required
              />
            </div>
          </div>

          <div className="field">
            <label className="label">
              <FaEnvelope className="icon" /> Email* {/* Champ email */}
              {errors.email && <span className="error-text"> - {errors.email}</span>}
            </label>
            <input
              type="email"
              name="email"
              value={nouvelUtilisateur.email}
              onChange={handleChange}
              className={`input ${errors.email ? 'input-error' : ''}`}
              required
            />
          </div>

          <div className="fieldGroup--">
            <div className="field">
              <label className="label">
                <FaUserCog className="icon" /> Rôle* {/* Champ rôle */}
                {errors.role && <span className="error-text"> - {errors.role}</span>}
              </label>
              <select
                name="role"
                value={nouvelUtilisateur.role}
                onChange={handleChange}
                className={`input ${errors.role ? 'input-error' : ''}`}
                required
              >
                <option value="">Sélectionner...</option>
                <option value="employe">Employé</option>
                <option value="administrateur">Administrateur</option>
              </select>
            </div>
            <div className="field">
              <label className="label">
                <FaBuilding className="icon" /> Site* {/* Champ site */}
                {errors.site && <span className="error-text"> - {errors.site}</span>}
              </label>
              <select
                name="site"
                value={nouvelUtilisateur.site}
                onChange={handleChange}
                className={`input ${errors.site ? 'input-error' : ''}`}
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

          <div className="buttonGroup">
            <button 
              type="button" 
              onClick={() => setShowSaveConfirmation(true)}
              className="button--Modifier"
            >
              <FaSave className="button-icon" /> Enregistrer {/* Bouton pour enregistrer */}
            </button>
            <button 
              type="button" 
              onClick={resetForm} 
              className="button----Annuler"
            >
              <FaTimes className="button-icon" /> Annuler {/* Bouton pour annuler */}
            </button>
          </div>

          {showSaveConfirmation && (
            <div className="confirmation-dialog-overlay"> {/* Boîte de confirmation pour l'enregistrement */}
              <div className="confirmation-dialog">
                <h3>Confirmation</h3>
                <p>Êtes-vous sûr de vouloir modifier cet utilisateur ?</p>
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
        </form>
      ) : (
        <>
          <div className="header-actions">
            <button 
              onClick={() => navigate("/ajout-utilisateur")} 
              className="button"
            >
              <FaUserPlus className="button-icon" /> Ajouter un Utilisateur {/* Bouton pour ajouter un utilisateur */}
            </button>
            
            <div className="searchContainer-utilisateur">
              <input
                type="text"
                placeholder="Rechercher par nom, email ou matricule"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="searchInput"
              /> 
            </div>
          </div>

          <div className="table-scroll-container"> {/* Conteneur pour le tableau avec défilement */}
            <table className="table">
              <thead>
                <tr>
                  <th className="th">ID</th>
                  <th className="th">Matricule</th>
                  <th className="th">Nom</th>
                  <th className="th">Email</th>
                  <th className="th">Rôle</th>
                  <th className="th">Site</th>
                  <th className="th">Date de création</th>
                  <th className="th">Statut</th>
                  <th className="th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUtilisateurs.length > 0 ? (
                  filteredUtilisateurs.map((utilisateur) => (
                    <tr key={utilisateur.id}> {/* Affiche chaque utilisateur dans une ligne */}
                      <td className="td">{utilisateur.id}</td>
                      <td className="td">{utilisateur.matricule}</td>
                      <td className="td">{utilisateur.nom_utilisateur}</td>
                      <td className="td">{utilisateur.email}</td>
                      <td className="td">{formatRole(utilisateur.role)}</td>
                      <td className="td">{utilisateur.site}</td>
                      <td className="td">{utilisateur.date_creation}</td>
                      <td className="td">
                        {utilisateur.statut === 1
                          ? "Actif"
                          : utilisateur.statut === 0
                          ? "En attente"
                          : "Désactivé"} {/* Affiche le statut */}
                      </td>
                      <td className="td actions">
                        <button 
                          onClick={() => handleEdit(utilisateur)} 
                          className="button--modifier"
                        >
                          <FaEdit className="button-icon" /> Modifier {/* Bouton pour modifier */}
                        </button>
                        <button 
                          onClick={() => {
                            setCurrentUserId(utilisateur.id);
                            setShowDeleteConfirmation(true);
                          }} 
                          className="button-supprimer"
                        >
                          <FaTrash className="button-icon" /> Supprimer {/* Bouton pour supprimer */}
                        </button>
                        {(utilisateur.statut === 0 || utilisateur.statut === 2) && (
                          <button 
                            onClick={() => {
                              setCurrentUserId(utilisateur.id);
                              setShowActivateConfirmation(true);
                            }} 
                            className="button-accepter"
                          >
                            <FaCheck className="button-icon" /> Activer {/* Bouton pour activer */}
                          </button>
                        )}
                        {utilisateur.statut === 1 && (
                          <button 
                            onClick={() => {
                              setCurrentUserId(utilisateur.id);
                              setShowDeactivateConfirmation(true);
                            }} 
                            className="button-Rejeter-Utilisateur"
                          >
                            <FaBan className="button-icon" /> Désactiver {/* Bouton pour désactiver */}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="9" className="td no-data">
                      Aucun utilisateur trouvé {/* Message si aucun utilisateur n'est trouvé */}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {showDeleteConfirmation && (
            <div className="confirmation-dialog-overlay"> {/* Boîte de confirmation pour la suppression */}
              <div className="confirmation-dialog">
                <h3>Confirmation</h3>
                <p>Êtes-vous sûr de vouloir supprimer cet utilisateur ?</p>
                <div className="confirmation-dialog-actions">
                  <button 
                    className="confirmation-btn confirmation-btn--confirm"
                    onClick={handleDelete}
                  >
                    Oui, supprimer
                  </button>
                  <button 
                    className="confirmation-btn confirmation-btn--cancel"
                    onClick={() => setShowDeleteConfirmation(false)}
                  >
                    Annuler
                  </button>
                </div>
              </div>
            </div>
          )}

          {showActivateConfirmation && (
            <div className="confirmation-dialog-overlay"> {/* Boîte de confirmation pour l'activation */}
              <div className="confirmation-dialog">
                <h3>Confirmation</h3>
                <p>Êtes-vous sûr de vouloir activer ce compte ?</p>
                <div className="confirmation-dialog-actions">
                  <button 
                    className="confirmation-btn confirmation-btn--confirm"
                    onClick={handleActivate}
                  >
                    Oui, activer
                  </button>
                  <button 
                    className="confirmation-btn confirmation-btn--cancel"
                    onClick={() => setShowActivateConfirmation(false)}
                  >
                    Annuler
                  </button>
                </div>
              </div>
            </div>
          )}

          {showDeactivateConfirmation && (
            <div className="confirmation-dialog-overlay"> {/* Boîte de confirmation pour la désactivation */}
              <div className="confirmation-dialog">
                <h3>Confirmation</h3>
                <p>Êtes-vous sûr de vouloir désactiver ce compte ?</p>
                <div className="confirmation-dialog-field">
                  <label>Raison de désactivation :</label>
                  <textarea
                    value={deactivateReason}
                    onChange={(e) => setDeactivateReason(e.target.value)}
                    placeholder="Saisissez la raison de désactivation"
                    required
                  /> {/* Champ pour la raison de désactivation */}
                </div>
                <div className="confirmation-dialog-actions">
                  <button 
                    className="confirmation-btn confirmation-btn--confirm"
                    onClick={handleDeactivate}
                    disabled={!deactivateReason}
                  >
                    Oui, désactiver
                  </button>
                  <button 
                    className="confirmation-btn confirmation-btn--cancel"
                    onClick={() => {
                      setShowDeactivateConfirmation(false);
                      setDeactivateReason("");
                    }}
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
  );
};

export default GestionUtilisateurs; // Exporte le composant pour utilisation dans d'autres parties de l'application