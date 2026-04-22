// Importation des hooks React pour gérer l'état et les effets secondaires
import React, { useState, useEffect } from 'react';
// Importation du fichier de styles CSS pour le composant
import '../styles/PowerBIReport.css';
// Importation du hook de navigation de react-router-dom
import { useNavigate } from 'react-router-dom';
// Importation du composant Navbar pour la barre de navigation
import Navbar from './Navbar';

// Fonction pour récupérer l'identifiant de session depuis le sessionStorage
const getSessionId = () => sessionStorage.getItem('sessionId');

// Fonction utilitaire pour récupérer une valeur du localStorage en utilisant une clé composite basée sur l'ID de session
const getItem = key => {
  const sid = getSessionId();
  return sid ? localStorage.getItem(`${key}_${sid}`) : null; // Construit une clé composite: ${key}_${sid} (ex: "userId_1748283896606")
};

// Déclaration du composant fonctionnel PowerBIReport
const PowerBIReport = () => {
  // État pour forcer le rechargement de l'iframe en incrémentant une clé
  const [refreshKey, setRefreshKey] = useState(0);
  // État pour stocker l'URL du rapport Power BI
  const [reportUrl, setReportUrl] = useState('');
  // Hook pour naviguer entre les routes de l'application
  const navigate = useNavigate();
  // État pour indiquer si le rapport est en cours de rafraîchissement
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fonction pour gérer le rafraîchissement du rapport
  const handleRefresh = () => {
    setIsRefreshing(true); // Indique que le rafraîchissement est en cours
    setRefreshKey(prevKey => prevKey + 1); // Incrémente la clé pour forcer le rechargement de l'iframe
    setTimeout(() => setIsRefreshing(false), 700); // Réinitialise l'état après 700ms
  };
  
  // Hook useEffect pour configurer l'URL du rapport Power BI au chargement
  useEffect(() => {
    const token = getItem('token'); // Récupère le token d'authentification
    const role = getItem('role'); // Récupère le rôle de l'utilisateur

    // Si aucun token n'est présent, redirige vers la page d'accueil
    if (!token) {
      navigate('/home');
    } else {
      // URL de base du rapport Power BI (rapport intégré via un lien public)
      let baseUrl = "https://app.powerbi.com/view?r=eyJrIjoiYzYwZjI1YWItMmEwZC00MTQ1LTlmNjktYWIzYWJlZjJjYzU5IiwidCI6ImRiZDY2NjRkLTRlYjktNDZlYi05OWQ4LTVjNDNiYTE1M2M2MSIsImMiOjl9";

      // Si l'utilisateur a le rôle 'utilisateur', ajout d'un filtre pour limiter les données affichées
      if (role === 'utilisateur') {
        // Ajoute un filtre à l'URL pour restreindre les données aux utilisateurs avec le rôle 'Utilisateur'
        baseUrl += "&filter=Users/Role eq 'Utilisateur'";
      }
      // Si l'utilisateur est administrateur, aucun filtre n'est appliqué (accès à toutes les données)

      // Mise à jour de l'URL du rapport dans l'état
      setReportUrl(baseUrl);
    }
  }, [navigate]); // Dépendance sur navigate pour revalider si le hook change

  // Rendu du composant
  return (
    <>
      <Navbar /> {/* Affichage de la barre de navigation */}
      <div className="powerbi-container">
        {/* Affichage de l'iframe uniquement si une URL de rapport est disponible */}
        {reportUrl && (
          <iframe
            key={refreshKey} // Clé pour forcer le rechargement de l'iframe lors du rafraîchissement
            title="Rapport Power BI" // Titre de l'iframe pour l'accessibilité
            width="100%" // Largeur pleine de l'iframe
            height="800" // Hauteur fixe de l'iframe
            src={reportUrl} // URL du rapport Power BI
            frameBorder="0" // Suppression de la bordure de l'iframe
            allowFullScreen={true} // Activation du mode plein écran
          />
        )}
      </div>

      {/* Bouton pour rafraîchir le rapport */}
      <div className="export-buttons">
        <button 
          onClick={handleRefresh} // Appelle la fonction de rafraîchissement
          className={`refresh-button ${isRefreshing ? 'refreshing' : ''}`} // Classe dynamique pour indiquer l'état
        >
          {isRefreshing ? '🔄' : '🔄 Rafraîchir'} {/* Affiche une icône seule pendant le rafraîchissement */}
        </button>
      </div>
    </>
  );
};

// Exportation du composant pour utilisation dans d'autres parties de l'application
export default PowerBIReport;