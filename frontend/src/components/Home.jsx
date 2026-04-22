// Importation des hooks React pour gérer l'état et les effets secondaires
import React, { useEffect, useState } from 'react';
// Importation du hook de navigation de react-router-dom
import { useNavigate } from 'react-router-dom';
// Importation du fichier de styles CSS pour le composant
import '../styles/Home.css';
// Importation du composant Navbar pour la barre de navigation
import Navbar from './Navbar';
// Importation des ressources statiques (images et icônes)

import heroBackground from '../assets/hero-bg.jpg';
import feature1Icon from '../assets/feature1.svg';
import feature2Icon from '../assets/feature2.svg';
import feature3Icon from '../assets/feature3.svg';
import feature4Icon from '../assets/feature4.svg';

import FacebookIcon from '../assets/facebook.jpg';
import LinkedInIcon from '../assets/linkedin.jpg';
import featureProfileIcon from '../assets/user settings.png'; // Icône pour la gestion du profil

// Fonction pour récupérer l'identifiant de session depuis le sessionStorage
const getSessionId = () => sessionStorage.getItem('sessionId');

// Fonction utilitaire pour récupérer une valeur du localStorage en utilisant une clé composite basée sur l'ID de session
const getItem = key => {
  const sid = getSessionId();
  return sid ? localStorage.getItem(`${key}_${sid}`) : null; // Construit une clé composite: ${key}_${sid} (ex: "userId_1748283896606")
};

// Déclaration du composant fonctionnel Home
const Home = () => {
  // Hook pour naviguer entre les routes de l'application
  const navigate = useNavigate();
  // État pour stocker les informations de l'utilisateur
  const [userData, setUserData] = useState({
    role: '',
    name: '',
    email: '',
    isAdmin: false,
    lastLogin: ''
  });

  // Hook useEffect pour vérifier l'authentification et charger les données utilisateur
  useEffect(() => {
    const sessionId = sessionStorage.getItem('sessionId');
    // Si aucun ID de session, redirige vers la page de connexion
    if (!sessionId) {
      navigate('/login');
      return;
    }
  
    // Récupération des données utilisateur depuis le localStorage
    const token = localStorage.getItem(`token_${sessionId}`);
    const role = localStorage.getItem(`role_${sessionId}`);
    const name = localStorage.getItem(`name_${sessionId}`);
    const email = localStorage.getItem(`email_${sessionId}`);
    const lastLogin = localStorage.getItem(`lastLogin_${sessionId}`);
  
    // Si aucun token, redirige vers la page de connexion
    if (!token) {
      navigate('/login');
      return;
    }

    // Mise à jour des données utilisateur dans l'état
    setUserData({
      role: role || '',
      name: name || '',
      email: email || '',
      isAdmin: role === 'administrateur', // Vérifie si l'utilisateur est administrateur
      lastLogin: lastLogin || ''
    });
  }, [navigate]); // Dépendance sur navigate pour revalider si le hook change

  // Fonction pour formater la date de dernière connexion
  const formatLastLogin = (lastLogin) => {
    if (!lastLogin) return 'Jamais connecté'; // Message par défaut si aucune connexion précédente
    return lastLogin; // Retourne la date telle quelle (pas de formatage supplémentaire)
  };

  // Rendu du composant
  return (
    <div className="app-container">
      <Navbar /> {/* Affichage de la barre de navigation */}
      
      <div className="content-container">
        {/* Section Hero */}
        <section className="hero-section" style={{ backgroundImage: `linear-gradient(rgba(0, 51, 102, 0.8), rgba(0, 91, 159, 0.8)), url(${heroBackground})` }}>
          <div className="hero-content1">
           
            
            {/* Carte d'informations utilisateur */}
            <div className="user-card">
              <div className="user-info">
                <div className="hero-text">
              {/* Titre personnalisé avec le nom de l'utilisateur */}
              <h1 className="hero-title">Bienvenue, <span className="user-name">{userData.name || 'Utilisateur'}</span></h1>
              <p className="user-role">{userData.role || 'Rôle non spécifié'}</p> {/* Rôle de l'utilisateur */}
                  <p className="user-email">{userData.email}</p> {/* Email de l'utilisateur */}
                  <p className="last-login">Dernière connexion: {formatLastLogin(userData.lastLogin)}</p> {/* Date de dernière connexion */}
              <p className="hero-subtitle">Plateforme WebReport - Optimisez votre gestion des données</p>
              <p className="hero-description">
                Accédez à des outils puissants pour analyser, suivre et améliorer vos processus métiers
              </p>
              {/* Bouton d'appel à l'action pour accéder au tableau de bord */}
              <button 
                className="hero-cta" 
                onClick={() => navigate('/dashboard')}
              >
                Accéder au tableau de bord
                <i className="fas fa-arrow-right"></i> {/* Icône de flèche */}
              </button>
              
            </div>
              </div>
            </div>
          </div>
          
          {/* Illustration du tableau de bord */}
          
        </section>

        {/* Section Fonctionnalités */}
        <section className="features-section">
          <div className="section-header">
            <h2 className="section-title">Fonctionnalités Principales</h2>
            <p className="section-subtitle">Découvrez les outils puissants de WebReport</p>
          </div>
          
          <div className="features-grid">
            {/* Carte pour le tableau de bord */}
            <div className="feature-card">
              <div className="feature-icon">
                <img src={feature1Icon} alt="Dashboard Icon" />
              </div>
              <h3>Tableau de bord intelligent</h3>
              <p>Visualisations interactives et indicateurs clés pour une prise de décision éclairée</p>
              <button 
                className="feature-button"
                onClick={() => navigate('/dashboard')}
              >
                Explorer <i className="fas fa-chevron-right"></i>
              </button>
            </div>
            
            {/* Carte pour la gestion des incidents */}
            <div className="feature-card">
              <div className="feature-icon">
                <img src={feature2Icon} alt="Incidents Icon" />
              </div>
              <h3>Gestion des Incidents</h3>
              <p>Suivi en temps réel, notifications et résolution collaborative des problèmes</p>
              <button 
                className="feature-button"
                onClick={() => navigate('/gestion-incidents')}
              >
                Gérer <i className="fas fa-chevron-right"></i>
              </button>
            </div>
            
            {/* Carte pour la gestion du profil */}
            <div className="feature-card">
              <div className="feature-icon">
                <img src={featureProfileIcon} alt="Profil Icon" />
              </div>
              <h3>Gérer le profil</h3>
              <p>Consulter et modifiez vos informations personnelles</p>
              <button 
                className="feature-button"
                onClick={() => navigate('/compte')}
              >
                Modifier le profil <i className="fas fa-chevron-right"></i>
              </button>
            </div>

            {/* Carte pour la communication */}
            <div className="feature-card">
              <div className="feature-icon">
                <img src={feature3Icon} alt="Communication Icon" />
              </div>
              <h3>Communication unifiée</h3>
              <p>Messagerie instantanée, partage de fichiers et espaces collaboratifs</p>
              <button 
                className="feature-button"
                onClick={() => navigate('/chat')}
              >
                Communiquer <i className="fas fa-chevron-right"></i>
              </button>
            </div>
            
            {/* Carte pour l'administration (visible uniquement pour les administrateurs) */}
            {userData.isAdmin && (
              <div className="feature-card">
                <div className="feature-icon">
                  <img src={feature4Icon} alt="Admin Icon" />
                </div>
                <h3>Administration centrale</h3>
                <p>Gestion des utilisateurs, permissions et configurations système</p>
                <button 
                  className="feature-button"
                  onClick={() => navigate('/gestion-utilisateurs')}
                >
                  Administrer <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Section Accès Rapide */}
        <section className="quick-actions">
          <div className="section-header">
            <h2 className="section-title">Accès Rapide</h2>
            <p className="section-subtitle">Actions fréquentes en un clic</p>
          </div>
          
          <div className="actions-grid">
            {/* Bouton pour le tableau de bord */}
            <button 
              className="action-button" 
              onClick={() => navigate('/dashboard')}
            >
              <div className="action-icon">
                <i className="fas fa-chart-line"></i>
              </div>
              <span>Tableau de bord</span>
            </button>
            
            {/* Bouton pour signaler un nouvel incident */}
            <button 
              className="action-button" 
              onClick={() => navigate('/gestion-incidents')}
            >
              <div className="action-icon">
                <i className="fas fa-exclamation-triangle"></i>
              </div>
              <span>Nouvel incident</span>
            </button>

            {/* Bouton pour consulter le profil */}
            <button 
              className="action-button" 
              onClick={() => navigate('/compte')}
            >
              <div className="action-icon">
                <i className="fas fa-exclamation-triangle"></i> {/* Note : icône potentiellement incorrecte, devrait correspondre au profil */}
              </div>
              <span>Consulter votre profil</span>
            </button>
            
            {/* Bouton pour la messagerie */}
            <button 
              className="action-button" 
              onClick={() => navigate('/chat')}
            >
              <div className="action-icon">
                <i className="fas fa-comments"></i>
              </div>
              <span>Messagerie</span>
            </button>
            
            {/* Bouton pour l'administration (visible uniquement pour les administrateurs) */}
            {userData.isAdmin && (
              <button 
                className="action-button" 
                onClick={() => navigate('/gestion-utilisateurs')}
              >
                <div className="action-icon">
                  <i className="fas fa-user-shield"></i>
                </div>
                <span>Administration</span>
              </button>
            )}
          </div>
        </section>

        {/* Pied de page */}
        <footer className="footer">
          <div className="footer-content">
            <div className="footer-brand">
              <h3>WebReport</h3>
              <p>Votre solution complète de business intelligence et gestion opérationnelle</p>
              {/* Section pour les liens vers les réseaux sociaux */}
              <div className="footer-section">
                <h3>Réseaux Sociaux</h3>
                <div className="social-icons">
                  <a href="https://www.linkedin.com/company/leoni/" aria-label="LinkedIn">
                    <img src={LinkedInIcon} alt="LinkedIn" />
                  </a>
                  <a href="https://www.facebook.com/LEONI.tunisia" aria-label="Facebook">
                    <img src={FacebookIcon} alt="Facebook" />
                  </a>
                </div>
              </div>
            </div>
            {/* Mention de copyright avec l'année dynamique */}
            <div className="copyright">
              © {new Date().getFullYear()} WebReport. Tous droits réservés.
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

// Exportation du composant pour utilisation dans d'autres parties de l'application
export default Home;