// Importation des hooks de React pour gérer l'état, les effets secondaires et les références
import React, { useState, useEffect, useRef } from 'react';
// Importation des hooks de navigation pour gérer les routes dans l'application
import { useNavigate, useLocation } from 'react-router-dom';
// Importation des icônes de la bibliothèque react-icons pour une interface utilisateur graphique
import { FaHome, FaUsers, FaComments, FaBug, FaChevronDown, FaUserCircle, FaCog, FaSignOutAlt } from 'react-icons/fa';
// Importation de la bibliothèque Socket.IO pour la communication en temps réel
import io from 'socket.io-client';
// Importation d'axios pour effectuer des requêtes HTTP
import axios from 'axios';
// Importation du fichier CSS pour styliser la barre de navigation
import '../styles/Navbar.css';
// Importation de l'image du logo utilisée dans la barre de navigation
import LOGO from '../assets/Logo Web Report.png';
// Importation du fichier audio pour les notifications
import notificationSound from '../assets/notification.mp3';

// Création d'une instance d'axios avec une URL de base pour les requêtes API
const api = axios.create({
  baseURL: 'http://localhost:5000/api',
});

// Fonction utilitaire pour récupérer l'ID de session depuis le sessionStorage
const getSessionId = () => sessionStorage.getItem('sessionId');

// Fonction utilitaire pour récupérer une valeur du localStorage avec une clé suffixée par l'ID de session
const getItem = key => {
  const sid = getSessionId();
  return sid ? localStorage.getItem(`${key}_${sid}`) : null;
};

// Composant principal de la barre de navigation
const Navbar = () => {
  // Hook pour naviguer entre les routes
  const navigate = useNavigate();
  // Hook pour obtenir l'emplacement actuel (URL) de l'application
  const location = useLocation();
  // État pour stocker les données de l'utilisateur
  const [userData, setUserData] = useState({
    role: getItem('role') || '',
    email: getItem('email') || '',
    username: getItem('name') || '',
    lastLogin: getItem('lastLogin') || ''
  });
  // État pour suivre le bouton actif dans la barre de navigation
  const [activeButton, setActiveButton] = useState(location.pathname);
  // État pour gérer l'ouverture/fermeture du menu mobile
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // État pour gérer l'affichage du menu déroulant de l'utilisateur
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  // État pour stocker le nombre de messages non lus
  const [unreadMessages, setUnreadMessages] = useState(parseInt(getItem('unreadMessages') || '0', 10));
  // État pour stocker le nombre de comptes en attente
  const [pendingAccounts, setPendingAccounts] = useState(parseInt(getItem('pendingAccounts') || '0', 10));
  // État pour gérer l'effet de défilement
  const [scrolled, setScrolled] = useState(false);
  // État pour stocker l'ID du destinataire actuel dans le chat
  const [currentReceiver, setCurrentReceiver] = useState('');
  // État pour vérifier si l'utilisateur a interagi avec la page
  const [hasInteracted, setHasInteracted] = useState(false);
  const [incidentCount, setIncidentCount] = useState(parseInt(getItem('incidentCount') || '0', 10));
  // Références pour les éléments DOM
  const dropdownRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const socketRef = useRef(null);
  const audioRef = useRef(new Audio(notificationSound));

  // Fonction pour formater la date de dernière connexion
  const formatLastLogin = (lastLogin) => {
    if (!lastLogin) return 'Jamais connecté';
    try {
      const [datePart, timePart] = lastLogin.split(' ');
      const [day, month, year] = datePart.split('/');
      const [hours, minutes] = timePart.split(':');
      const parsedDate = new Date(year, month - 1, day, hours, minutes);
      return parsedDate.toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      console.error('Erreur lors du formatage de lastLogin:', error);
      return 'Date invalide';
    }
  };

  // Effet pour initialiser les données utilisateur et gérer l'effet de défilement
  useEffect(() => {
    const sid = getSessionId();
    if (!sid) return;

    const role = getItem('role');
    const email = getItem('email');
    const username = getItem('name');
    const lastLogin = getItem('lastLogin');

    setUserData({
      role: role || '',
      email: email || '',
      username: username || '',
      lastLogin: formatLastLogin(lastLogin)
    });

    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Effet pour fermer les menus déroulants lorsqu'on clique à l'extérieur
  useEffect(() => {
    const handleClickOutside = e => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowUserDropdown(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Effet pour précharger le fichier audio des notifications
  useEffect(() => {
    audioRef.current.load();
  }, []);

  // Effet pour détecter une interaction utilisateur
  useEffect(() => {
    const handleInteraction = () => {
      setHasInteracted(true);
      document.removeEventListener('click', handleInteraction);
    };
    document.addEventListener('click', handleInteraction);
    return () => document.removeEventListener('click', handleInteraction);
  }, []);

  // Fonction pour jouer le son de notification
  const playNotificationAudio = () => {
    if (hasInteracted) {
      audioRef.current.play().catch(e => console.error('Erreur de lecture audio:', e));
    }
  };



  // Effet pour récupérer le nombre initial de comptes en attente
  useEffect(() => {
    const fetchPendingAccounts = async () => {
      try {
        const token = getItem('token');
        const role = getItem('role');
        if (!token || role !== 'administrateur') return;
        const response = await api.get('/utilisateurs/pending-count', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setPendingAccounts(response.data.pendingCount || 0);
        localStorage.setItem(`pendingAccounts_${getSessionId()}`, response.data.pendingCount.toString());
      } catch (error) {
        console.error('Erreur lors de la récupération du nombre de comptes en attente:', error);
      }
    };
    fetchPendingAccounts();
  }, []);

  // Effet pour récupérer le nombre initial d'incidents
  useEffect(() => {
    const fetchIncidentCount = async () => {
      try {
        const token = getItem('token');
        if (!token) return;
        const response = await api.get('/incidents/count', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setIncidentCount(response.data.incidentCount || 0);
        localStorage.setItem(`incidentCount_${getSessionId()}`, response.data.incidentCount.toString());
      } catch (error) {
        console.error('Erreur lors de la récupération du nombre d\'incidents:', error);
      }
    };
    fetchIncidentCount();
  }, []);

  // Effet pour gérer les notifications en temps réel via Socket.IO
  useEffect(() => {
    const token = getItem('token');
    const role = getItem('role');
    if (!token) return;

    socketRef.current = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
      auth: { token },
      reconnectionAttempts: 3
    });

    if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
      Notification.requestPermission();
    }

    socketRef.current.on('new_notification', ({ sender, senderName, message }) => {
      const isInChatWithSender = location.pathname === '/chat' && currentReceiver === sender;
      if (!isInChatWithSender) {
        setUnreadMessages(prev => {
          const newCount = prev + 1;
          localStorage.setItem(`unreadMessages_${getSessionId()}`, newCount.toString());
          return newCount;
        });
        playNotificationAudio();

        
      }
    });

    if (role === 'administrateur') {
      socketRef.current.on('new_account_request', () => {
        setPendingAccounts(prev => {
          const newCount = prev + 1;
          localStorage.setItem(`pendingAccounts_${getSessionId()}`, newCount.toString());
          return newCount;
        });
        playNotificationAudio();

        if (Notification.permission === 'granted') {
          new Notification('Nouvelle demande d\'inscription', {
            body: 'Une nouvelle demande de création de compte a été ajoutée.',
            icon: '/favicon.ico'
          });
        }
      });
    }

    socketRef.current.on('mark_as_', ({ messageIds, receiver }) => {
      if (receiver === userData.email) {
        setUnreadMessages(prev => {
          const newCount = Math.max(0, prev - messageIds.length);
          localStorage.setItem(`unreadMessages_${getSessionId()}`, newCount.toString());
          return newCount;
        });
      }
    });

    socketRef.current.on('current_receiver', ({ receiver }) => {
      setCurrentReceiver(receiver);
    });

    return () => {
      socketRef.current.off('new_notification');
      socketRef.current.off('new_account_request');
      
      socketRef.current.off('current_receiver');
      socketRef.current.disconnect();
    };
  }, [userData.email, currentReceiver, location.pathname]);

  // Effet pour réinitialiser les compteurs de notifications
  useEffect(() => {
    if (location.pathname === '/chat') {
      setUnreadMessages(0);
      localStorage.setItem(`unreadMessages_${getSessionId()}`, '0');
    }
    if (location.pathname === '/gestion-utilisateurs') {
      setPendingAccounts(0);
      localStorage.setItem(`pendingAccounts_${getSessionId()}`, '0');
    }
  }, [location.pathname]);

  // Fonction pour gérer la déconnexion
  const handleLogout = () => {
    const sid = getSessionId();
    if (sid) {
      ['token', 'role', 'email', 'userId', 'name', 'lastLogin', 'unreadMessages', 'pendingAccounts', 'incidentCount'].forEach(k =>
        localStorage.removeItem(`${k}_${sid}`)
      );
      sessionStorage.removeItem('sessionId');
    }
    navigate('/login');
    window.location.reload();
  };

  // Fonction pour naviguer vers une route
  const navigateTo = path => {
    setActiveButton(path);
    setIsMenuOpen(false);
    navigate(path);
  };

  // Liste des éléments de navigation
  const navItems = [
    { path: '/home', name: 'Accueil', icon: <FaHome />, visible: true },
    { path: '/dashboard', name: 'Tableau de bord', icon: <FaCog />, visible: true },
    {
      path: '/gestion-incidents',
      name: 'Incidents',
      icon: (
        <div className="icon-with-badge">
          <FaBug />
          {incidentCount > 0 && (
            <span className="notification-badge">
              {incidentCount > 9 ? '9+' : incidentCount}
            </span>
          )}
        </div>
      ),
      visible: true
    },
    {
      path: '/gestion-utilisateurs',
      name: 'Utilisateurs',
      icon: (
        <div className="icon-with-badge">
          <FaUsers />
          {pendingAccounts > 0 && userData.role === 'administrateur' && (
            <span className="notification-badge">
              {pendingAccounts > 9 ? '9+' : pendingAccounts}
            </span>
          )}
        </div>
      ),
      visible: userData.role === 'administrateur'
    },
    {
      path: '/chat',
      name: 'Discussion',
      icon: (
        <div className="icon-with-badge">
          <FaComments />
          {unreadMessages > 0 && (
            <span className="notification-badge">
              {unreadMessages > 9 ? '9+' : unreadMessages}
            </span>
          )}
        </div>
      ),
      visible: true
    }
  ];

  // Rendu du composant
  return (
    <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="navbar-container">
        <div className="navbar-brand" onClick={() => navigateTo('/home')}>
          <div className="logo">
            <span className="logo-icon">
              <img src={LOGO} alt="Dashboard Illustration" />
            </span>
          </div>
          <span className="app-name">WebReport</span>
        </div>

        <div className="navbar-links">
          {navItems.filter(i => i.visible).map(i => (
            <button
              key={i.path}
              onClick={() => navigateTo(i.path)}
              className={`nav-button ${activeButton === i.path ? 'active' : ''}`}
            >
              <span className="nav-icon">{i.icon}</span>
              {i.name}
            </button>
          ))}
        </div>

        <div className="navbar-user-section">
          {userData.email && (
            <div className="user-dropdown" ref={dropdownRef}>
              <button
                className="user-button"
                onClick={e => {
                  e.stopPropagation();
                  setShowUserDropdown(s => !s);
                }}
              >
                <FaUserCircle className="user-avatar" />
                <span className="username">
                  {userData.username || userData.email.split('@')[0]}
                </span>
                <FaChevronDown className={`dropdown-arrow ${showUserDropdown ? 'rotate' : ''}`} />
              </button>

              {showUserDropdown && (
                <div className="dropdown-menu">
                  <div className="user-info1">
                    <FaUserCircle className="dropdown-avatar" />
                    <div>
                      <button onClick={() => navigate("/compte")} className="button button-ajouter">
                        Consulter le profil
                      </button>
                    </div>
                  </div>
                  <div className="dropdown-divider"></div>
                  <div className="last-login">
                    <span>Dernière connexion :</span>
                    <span className="login-time">{userData.lastLogin}</span>
                  </div>
                  <button onClick={handleLogout} className="logout-button">
                    <FaSignOutAlt /> Déconnexion
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            className={`mobile-menu-button ${isMenuOpen ? 'open' : ''}`}
            onClick={() => setIsMenuOpen(s => !s)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="mobile-menu" ref={mobileMenuRef}>
          {navItems.filter(i => i.visible).map(i => (
            <button
              key={i.path}
              onClick={() => navigateTo(i.path)}
              className={`mobile-nav-button ${activeButton === i.path ? 'active' : ''}`}
            >
              <span className="mobile-nav-icon">{i.icon}</span>
              {i.name}
            </button>
          ))}
          {!!getItem('token') && (
            <button onClick={handleLogout} className="mobile-logout-button">
              <FaSignOutAlt /> Déconnexion
            </button>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;