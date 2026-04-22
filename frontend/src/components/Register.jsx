
// Importation de React et des hooks useState et useEffect pour gérer l'état et les effets secondaires
import React, { useState, useEffect } from "react";

// Importation d'axios pour effectuer des requêtes HTTP vers le backend
import axios from "axios";

// Importation du hook useNavigate pour gérer la navigation dans l'application
import { useNavigate } from "react-router-dom";

// Importation du fichier CSS pour appliquer les styles spécifiques à ce composant
import '../styles/Register.css';

import { FaEye, FaEyeSlash } from 'react-icons/fa'; // Importation des icônes pour le masquage du mot de passe

// Définition du composant Register pour l'inscription de nouveaux utilisateurs
const Register = () => {
    // État pour stocker les données du formulaire d'inscription
    const [formData, setFormData] = useState({
        matricule: "",
        nom_utilisateur: "",
        email: "",
        mot_de_passe: "",
        confirm_mdps: "",
        site: ""
    });

    // État pour gérer l'affichage ou le masquage du mot de passe
    const [showPassword, setShowPassword] = useState(false);

    // État pour stocker les erreurs de validation ou de requête
    const [errors, setErrors] = useState({
        
        matricule: "",
        nom_utilisateur: "",
        email: "",
        mot_de_passe: "",
        confirm_mdps: "",
        site: ""
    });

    // État pour indiquer si l'inscription a réussi
    const [success, setSuccess] = useState(false);

    // État pour gérer l'affichage de l'indicateur de chargement pendant la soumission
    const [isLoading, setIsLoading] = useState(false);

    // Hook de navigation pour rediriger l'utilisateur après l'inscription
    const navigate = useNavigate();

    // Effet pour gérer la redirection après une inscription réussie
    useEffect(() => {
        if (success) {
            // Configure un minuteur pour rediriger vers la page de connexion après 1.5 secondes
            const timer = setTimeout(() => {
                navigate("/login");
            }, 1500);
            // Nettoie le minuteur lors du démontage du composant pour éviter les fuites de mémoire
            return () => clearTimeout(timer);
        }
    }, [success, navigate]);

    // Gestionnaire pour mettre à jour les champs du formulaire lors de la saisie
    const handleChange = (e) => {
        const { name, value } = e.target; // Récupère le nom et la valeur du champ modifié
        // Met à jour l'état du formulaire avec la nouvelle valeur
        setFormData(prev => ({// Met à jour l'état des champs
            ...prev,// Conserve les données des autres champs
            [name]: value
        }));


        // Mise à jour des erreurs en fonction de la valeur
   if (errors[name]) {  // Vérifie s'il y a une erreur pour ce champ
    setErrors(prev => ({  // Met à jour l'état des erreurs
      ...prev,           // Conserve les autres erreurs
      [name]: "", // Efface l'erreur du champ actuel
              
    }));
  }
};


    // Fonction pour valider les données du formulaire avant soumission
    const validateForm = () => {
        let isValid = true; // Indicateur de validité du formulaire
        // Initialisation des erreurs pour chaque champ
        const newErrors = {
            matricule: "",
            nom_utilisateur: "",
            email: "",
            mot_de_passe: "",
            confirm_mdps: "",
            site: "",
           
        };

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

        // Validation de l'email : doit respecter le format d'une adresse email valide
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = "Veuillez entrer un email valide";
            isValid = false;
        }

        // Validation du mot de passe : doit contenir au moins 8 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial
        if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}/.test(formData.mot_de_passe)) {
            newErrors.mot_de_passe = "8+ caractères (majuscule, minuscule, chiffre et spécial)";
            isValid = false;
        }

        // Validation de la confirmation du mot de passe : doit correspondre au mot de passe
        if (formData.mot_de_passe !== formData.confirm_mdps) {
            newErrors.confirm_mdps = "Les mots de passe ne correspondent pas";
            isValid = false;
        }

        // Validation du site : doit être sélectionné
        if (!formData.site) {
            newErrors.site = "Veuillez sélectionner un site";
            isValid = false;
        }

        // Mise à jour de l'état des erreurs avec les nouvelles erreurs
        setErrors(newErrors);
        return isValid; // Retourne true si le formulaire est valide, false sinon
    };

    // Gestionnaire pour soumettre le formulaire
    // Définition de la fonction handleSubmit pour gérer la soumission du formulaire
const handleSubmit = async (e) => {
    // Empêche le comportement par défaut du formulaire (rechargement de la page)
    e.preventDefault();
    
    // Active l'état de chargement (par exemple, pour afficher un spinner)
    setIsLoading(true);
  
    // Vérifie la validité des données du formulaire
    // Si la validation échoue, désactive le chargement et arrête l'exécution
    if (!validateForm()) {
      setIsLoading(false);
      return;
    }
  
    // Bloc try-catch pour gérer les erreurs potentielles lors de la requête
    try {
      // Création de l'objet payload avec les données du formulaire et un rôle fixe "employe"
      const payload = {
        ...formData, // Copie toutes les propriétés de formData
        role: "employe" // Ajoute ou remplace la propriété role
      };
      
      // Affiche le payload dans la console
      console.log('Envoi de la requête register :', payload);
      
      // Envoie une requête POST à l'API pour enregistrer un nouvel utilisateur
      const response = await axios.post('http://localhost:5000/api/auth/register', payload, {
        headers: { 'Content-Type': 'application/json' } // Spécifie le type de contenu JSON
      });
  
      // Vérifie si la requête a réussi (statut 201 pour création réussie)
      if (response.status === 201) {
        // Met à jour l'état pour indiquer un succès
        setSuccess(true);
        // Redirige vers la page de connexion après 1,5 seconde
        setTimeout(() => {
          navigate("/login");
        }, 1500);
      }
    } catch (error) {
      // Gestion des erreurs en cas d'échec de la requête
      if (error.response) {
        // Si l'erreur provient d'une réponse du serveur
        const { status, data } = error.response;
        if (status === 409) {
          // Cas spécifique : erreur 409 (conflit, par exemple email déjà utilisé)
          setErrors(prev => ({
            ...prev,
            [data.field || 'general']: data.message // Associe l'erreur au champ concerné ou à 'general'
          }));
        } else {
          // Autres erreurs du serveur
          setErrors(prev => ({
            ...prev,
            general: data.message || 'Erreur lors de l\'inscription' // Message d'erreur par défaut
          }));
        }
      } else {
        // Erreur réseau (pas de réponse du serveur)
        setErrors(prev => ({
          ...prev,
          general: 'Erreur réseau, veuillez réessayer' // Message pour erreur réseau
        }));
      }
    } finally {
      // Désactive l'état de chargement, que la requête réussisse ou échoue
      setIsLoading(false);
    }
  };
    // Gestionnaire pour rediriger vers la page de connexion
    const handleLoginRedirect = () => navigate("/login");

    // Rendu du composant
    return (
        <div className="interstellar-registration-container">
            <div className="cosmic-registration-card">
                <div className="registration-event-horizon-header">
                    <h1 className="quantum-registration-title">Créer votre Compte</h1>
                    {errors.general && (
                        <div className="error-message">
                            <strong>Erreur :</strong> {errors.general}
                        </div>
                    )}
                </div>

                {success ? (
                    <div className="quantum-success-message">
                        <p>✅ Inscription réussie !</p>
                        <p>Redirection vers la page de connexion...</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} noValidate className="galactic-form-body">
                        <div className="stellar-input-group">
                            <div className="nebula-input-field">
                                <label htmlFor="matricule" className="astro-label">
                                    Matricule*
                                    {errors.matricule && <span className="error-text"> - {errors.matricule}</span>}
                                </label>
                                <input
                                    type="text"
                                    id="matricule"
                                    name="matricule"
                                    value={formData.matricule}
                                    onChange={handleChange}
                                    className={`cosmic-input ${errors.matricule ? 'input-event-horizon-error' : ''}`}
                                    placeholder="1234 (4 chiffres minimum)"
                                    required
                                />
                            </div>

                            <div className="nebula-input-field">
                                <label htmlFor="nom_utilisateur" className="astro-label">
                                    Nom complet*
                                    {errors.nom_utilisateur && <span className="error-text"> - {errors.nom_utilisateur}</span>}
                                </label>
                                <input
                                    type="text"
                                    id="nom_utilisateur"
                                    name="nom_utilisateur"
                                    value={formData.nom_utilisateur}
                                    onChange={handleChange}
                                    className={`cosmic-input ${errors.nom_utilisateur ? 'input-event-horizon-error' : ''}`}
                                    placeholder="Votre nom complet"
                                    required
                                />
                            </div>
                        </div>

                        <div className="nebula-input-field" style={{ marginBottom: '1.5rem' }}>
                            <label htmlFor="email" className="astro-label">
                                Email*
                                {errors.email && <span className="error-text"> - {errors.email}</span>}
                            </label>
                            <input
                                type="email"
                                id="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                className={`cosmic-input ${errors.email ? 'input-event-horizon-error' : ''}`}
                                placeholder="exemple@domaine.com"
                                required
                            />
                        </div>

                        <div className="stellar-input-group">
                            <div className="nebula-input-field">
                                <label htmlFor="mot_de_passe" className="astro-label">
                                    Mot de passe*
                                    {errors.mot_de_passe && <span className="error-text"> - {errors.mot_de_passe}</span>}
                                </label>
                                <div className="password-event-horizon">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        id="mot_de_passe"
                                        name="mot_de_passe"
                                        value={formData.mot_de_passe}
                                        onChange={handleChange}
                                        className={`cosmic-input ${errors.mot_de_passe ? 'input-event-horizon-error' : ''}`}
                                        placeholder="8+ caractères complexes"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="password-cosmic-visibility-toggle"
                                        title={showPassword ? "Masquer" : "Afficher"}
                                    >
                                        {showPassword ?  <FaEyeSlash /> : <FaEye />}
                                    </button>
                                </div>
                            </div>

                            <div className="nebula-input-field">
                                <label htmlFor="confirm_mdps" className="astro-label">
                                    Confirmation*
                                    {errors.confirm_mdps && <span className="error-text"> - {errors.confirm_mdps}</span>}
                                </label>
                                <div className="password-event-horizon">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        id="confirm_mdps"
                                        name="confirm_mdps"
                                        value={formData.confirm_mdps}
                                        onChange={handleChange}
                                        className={`cosmic-input ${errors.confirm_mdps ? 'input-event-horizon-error' : ''}`}
                                        placeholder="Retapez votre mot de passe"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="password-cosmic-visibility-toggle"
                                    >
                                        {showPassword ?  <FaEyeSlash /> : <FaEye />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="stellar-input-group">
                            <div className="nebula-input-field">
                                <label htmlFor="site" className="astro-label">
                                    Site*
                                    {errors.site && <span className="error-text"> - {errors.site}</span>}
                                </label>
                                <select
                                    id="site"
                                    name="site"
                                    value={formData.site}
                                    onChange={handleChange}
                                    className={`cosmic-input ${errors.site ? 'input-event-horizon-error' : ''}`}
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

                        <div className="galactic-action-buttons">
                            <button 
                                type="submit" 
                                className="cosmic-submit-button"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <>
                                        <span className="quantum-spinner"></span>
                                        En cours...
                                    </>
                                ) : "S'inscrire"}
                            </button>
                            
                            <div className="wormhole-redirect-section">
                                Déjà inscrit? 
                                <button
                                    type="button"
                                    className="hyperlink-login-button"
                                    onClick={handleLoginRedirect}
                                >
                                    Se connecter
                                </button>
                            </div>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

// Exportation du composant pour qu'il puisse être utilisé dans d'autres parties de l'application
export default Register;
