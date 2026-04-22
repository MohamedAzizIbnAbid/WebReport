import React, { useState, useEffect } from 'react';
import { FaTimes } from 'react-icons/fa';
import io from 'socket.io-client';
import '../styles/Notification.css';
import notificationSound from '../assets/notification.mp3';

const getSessionId = () => sessionStorage.getItem('sessionId');

const getItem = key => {
  const sid = getSessionId();
  return sid ? localStorage.getItem(`${key}_${sid}`) : null;
};

const Notification = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const userEmail = getItem('email');
  const sessionId = getSessionId();

  // Demander la permission pour les notifications du navigateur
  useEffect(() => {
    if ('Notification' in window && typeof Notification.requestPermission === 'function') {
      if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            console.log('Permission de notification accordée');
          }
        }).catch(error => {
          console.error('Erreur lors de la demande de permission de notification:', error);
        });
      }
    } else {
      console.warn('L\'API Notification n\'est pas disponible ou requestPermission n\'est pas supporté');
    }
  }, []);

  // Initialisation du socket et gestion des événements
  useEffect(() => {
    const token = getItem('token');
    if (!token || !userEmail || !sessionId) {
      console.log('Connexion socket impossible : token, email ou sessionId manquant');
      return;
    }

    const socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
      auth: { token, sessionId },
      reconnectionAttempts: 3,
    });

    socket.on('connect', () => {
      console.log(`Socket connecté pour ${userEmail} (session: ${sessionId})`);
    });

    socket.on('connect_error', (error) => {
      console.error(`Erreur de connexion socket pour ${userEmail}:`, error.message);
    });

    // Notification pour une nouvelle demande de compte (administrateurs uniquement)
    socket.on('new_account_request', (data) => {
      console.log('Reçu new_account_request:', data); // Log pour débogage
      if (!data || !data.user || !data.user.nom_utilisateur) {
        console.error('Payload new_account_request invalide:', data);
        return;
      }
      if (getItem('role') === 'administrateur' && data.created_by !== userEmail) {
        showNotification(`Nouvelle demande d'inscription de ${data.user.nom_utilisateur} !`);
      } else {
        console.log('Notification new_account_request ignorée:', {
          role: getItem('role'),
          created_by: data.created_by,
          userEmail
        });
      }
    });

  

    // Notification pour un nouvel incident
    socket.on('new_incident', ({ titre, gravite, created_by } = {}) => {
      if (!titre || !gravite) {
        console.error('Payload new_incident invalide:', { titre, gravite, created_by });
        return;
      }
      if (created_by !== userEmail) {
        console.log(`Reçu new_incident: ${titre} (Gravité: ${gravite})`);
        showNotification(`Nouvel incident ajouté : ${titre} (Gravité: ${gravite})`);
      }
    });

    // Nettoyage lors du démontage du composant
    return () => {
      console.log(`Déconnexion socket pour ${userEmail} (session: ${sessionId})`);
      socket.disconnect();
    };
  }, [userEmail, sessionId]);

  // Fonction pour afficher une notification
  const showNotification = (message) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('Web Report', {
          body: message,
          icon: '/favicon.ico'
        });
      } catch (error) {
        console.error('Erreur lors de la création de la notification:', error);
      }
    }

    const newNotification = {
      id: Date.now(),
      message,
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };
    
    console.log(`Affichage notification: ${message}`);
    setNotifications(prev => [...prev, newNotification]);
    
    const audio = new Audio(notificationSound);
    audio.play().catch(e => console.error('Erreur de lecture audio', e));
    
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== newNotification.id));
    }, 5000);
  };

  // Fonction pour fermer manuellement une notification
  const dismissNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  return (
    <>
      <div className="notification-container">
        {notifications.map(notification => (
          <div key={notification.id} className="notification-alert">
            <div className="notification-content">
              <span>{notification.message}</span>
              <span className="notification-timestamp">{notification.timestamp}</span>
              <button
                onClick={() => dismissNotification(notification.id)}
                className="notification-dismiss"
                aria-label="Fermer la notification"
              >
                <FaTimes />
              </button>
            </div>
          </div>
        ))}
      </div>
      {children}
    </>
  );
};

export default Notification;