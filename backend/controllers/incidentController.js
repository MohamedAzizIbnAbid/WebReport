const Incident = require('../models/incidentModel');
const sendEmail = require('../config/mailer');
const { getIo, emitToUser } = require('../socket');
const { poolPromise, sql } = require('../config/db');
const jwt = require('jsonwebtoken');

const incidentController = {
  sendIncidentEmail: async (email, incident) => {
    if (!incident || !incident.titre || !incident.description || !incident.gravite) {
      throw new Error('Données de l\'incident incomplètes ou non définies');
    }
    const subject = `🔔 [${incident.gravite.toUpperCase()}] Nouvel incident signalé : ${incident.titre}`;
    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2 style="color: #d32f2f;">🚨 Un nouvel incident a été signalé</h2>
        <p><strong>📌 Titre :</strong> ${incident.titre}</p>
        <p><strong>📝 Description :</strong> ${incident.description}</p>
        <p><strong>⚠️ Gravité :</strong> <span style="color: ${incident.gravite === 'Élevée' ? '#d32f2f' : incident.gravite === 'Moyenne' ? '#ffa000' : '#388e3c'};">${incident.gravite}</span></p>
        <p><strong>📅 Date du signalement :</strong> ${new Date().toLocaleString()}</p>
        <hr>
        <p>Merci de prendre les mesures nécessaires dès que possible.</p>
        <p>Cordialement,</p>
        <p><em>Le système de web report</em></p>
      </div>
    `;
    try {
      await sendEmail(email, subject, html);
      console.log(`📧 Email envoyé à ${email} concernant l'incident : "${incident.titre}"`);
    } catch (error) {
      console.error(`❌ Erreur lors de l'envoi de l'email à ${email} :`, error.message);
      throw error;
    }
  },

  notifyResponsableCreation: async (email, incident) => {
    const subject = `🆕 Nouvel incident créé : ${incident.titre}`;
    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <h2 style="color: #1976d2;">📥 Un nouvel incident a été enregistré</h2>
          <p><strong>📌 Titre :</strong> ${incident.titre}</p>
          <p><strong>📝 Description :</strong> ${incident.description}</p>
          <p><strong>⚠️ Gravité :</strong> 
            <span style="color: ${incident.gravite === 'Élevée' ? '#d32f2f' : incident.gravite === 'Moyenne' ? '#ffa000' : '#388e3c'};">
              ${incident.gravite}
            </span>
          </p>
          <p><strong>📅 Date de création :</strong> ${new Date().toLocaleString()}</p>
          <hr>
          <p>Merci de consulter ce nouvel incident sur le système dès que possible.</p>
          <p>Cordialement,</p>
          <p><em>Le système de Web Report</em></p>
      </div>
    `;
    try {
      await sendEmail(email, subject, html);
      console.log(`📧 Email de création envoyé à ${email}`);
    } catch (error) {
      console.error(`❌ Erreur lors de l'envoi de l'email de création :`, error.message);
      throw error;
    }
  },

  getAllIncidents: async (req, res) => {
    try {
      const incidents = await Incident.getAll();
      res.status(200).json(incidents);
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération des incidents', error });
    }
  },

  createIncident: async (req, res) => {
    try {
      const { titre, description, gravite, email_responsable, categorie } = req.body;

      console.log('createIncident - Données reçues:', { titre, description, gravite, email_responsable, categorie });

      if (!titre || !description || !gravite || !email_responsable || !categorie) {
        return res.status(400).json({ message: 'Tous les champs sont obligatoires' });
      }

      const existingIncident = await Incident.getByTitle(titre);
      if (existingIncident) {
        return res.status(400).json({ message: 'Un incident avec ce titre existe déjà' });
      }

      const cree_par = req.user.email; // Utiliser l'email du JWT
      console.log('createIncident - Utilisateur authentifié:', cree_par);

      // Vérifier si l'utilisateur existe (par email)
      const pool = await poolPromise;
      const userCheck = await pool.request()
        .input('cree_par', sql.VarChar, cree_par)
        .query('SELECT email FROM dbo.Compte WHERE email = @cree_par');
      if (!userCheck.recordset.length) {
        return res.status(400).json({ message: 'L\'utilisateur authentifié n\'existe pas' });
      }

      // Créer l'incident
      const incidentId = await Incident.create(titre, description, gravite, email_responsable, categorie, cree_par);
      const incident = { 
        id: incidentId, 
        titre, 
        description, 
        gravite, 
        email_responsable,
        categorie,
        cree_par
      };

      try {
        await incidentController.notifyResponsableCreation(email_responsable, incident);
      } catch (emailError) {
        console.error(`Erreur lors de l'envoi de l'email : ${emailError.message}`);
      }

      try {
        emitToUser(email_responsable, 'new_incident', {
          titre,
          gravite,
          description,
          created_at: new Date().toISOString(),
          created_by: req.user.email,
          cree_par
        });
        console.log(`📢 Événement new_incident émis à ${email_responsable}`);
      } catch (socketError) {
        console.error(`Erreur lors de l'émission Socket.IO : ${socketError.message}`);
      }

      res.status(201).json({ 
        message: 'Incident créé avec succès', 
        id: incidentId 
      });
    } catch (error) {
      console.error('createIncident - Erreur complète:', {
        message: error.message,
        stack: error.stack,
      });
      res.status(500).json({ 
        message: 'Erreur lors de la création de l\'incident', 
        error: error.message 
      });
    }
  },

  getIncidentCount: async (req, res) => {
    try {
      const count = await Incident.getCount();
      res.status(200).json({ incidentCount: count });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération du nombre d\'incidents', error });
    }
  },

  updateIncident: async (req, res) => {
    try {
      const { id } = req.params;
      const { titre, description, gravite, email_responsable } = req.body;

      const oldIncident = await Incident.getById(id);
      if (!oldIncident) {
        return res.status(404).json({ message: 'Incident non trouvé' });
      }

      const titreToUse = titre && titre.trim() !== '' ? titre : oldIncident.titre;

      if (titreToUse !== oldIncident.titre) {
        const existingIncident = await Incident.getByTitle(titreToUse);
        if (existingIncident && existingIncident.id !== id) {
          return res.status(400).json({ message: 'Un autre incident avec ce titre existe déjà' });
        }
      }

      await Incident.update(id, titreToUse, description, gravite, email_responsable);

      const updatedIncident = await Incident.getById(id);

      const changes = [];
      if (oldIncident.titre !== updatedIncident.titre) {
        changes.push(`Titre : ${oldIncident.titre} → ${updatedIncident.titre}`);
      }
      if (oldIncident.description !== updatedIncident.description) {
        changes.push(`Description : ${oldIncident.description} → ${updatedIncident.description}`);
      }
      if (oldIncident.gravite !== updatedIncident.gravite) {
        changes.push(`Gravité : ${oldIncident.gravite} → ${updatedIncident.gravite}`);
      }
      if (oldIncident.email_responsable !== updatedIncident.email_responsable) {
        changes.push(`Email responsable : ${oldIncident.email_responsable} → ${updatedIncident.email_responsable}`);
      }

      if (changes.length > 0) {
        const subject = `🔌 [${updatedIncident.gravite.toUpperCase()}] Incident modifié : ${updatedIncident.titre}`;
        const html = `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <h2 style="color: rgb(15, 47, 82);">✏️ Modification d'un incident</h2>
            <p>Bonjour,</p>
            <p>L'incident <strong>${updatedIncident.titre}</strong> a été modifié. Voici les changements effectués :</p>
            <ul>
              ${changes.map(change => `<li>${change}</li>`).join('')}
            </ul>
            <p><strong>⚠️ Gravité actuelle :</strong> <span style="color: ${
              updatedIncident.gravite === 'Élevée' ? '#d32f2f' : 
              updatedIncident.gravite === 'Moyenne' ? '#ffa000' : '#388e3c'
            };">${updatedIncident.gravite}</span></p>
            <p><strong>📅 Date de modification :</strong> ${new Date().toLocaleString()}</p>
            <p>Si vous n'êtes pas à l'origine de ces modifications, veuillez contacter l'administrateur immédiatement.</p>
            <hr>
            <p>Merci de votre confiance,</p>
            <p><em>L'équipe de Web Report</em></p>
          </div>
        `;
        try {
          await sendEmail(updatedIncident.email_responsable, subject, html);
          console.log(`📧 Email de modification envoyé à ${updatedIncident.email_responsable}`);
        } catch (emailError) {
          console.error(`❌ Erreur lors de l'envoi de l'email de modification :`, emailError.message);
        }
      }

      res.status(200).json({ message: 'Incident modifié avec succès' });
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la modification de l’incident', error });
    }
  },

  deleteIncident: async (req, res) => {
    try {
      const { id } = req.params;
      await Incident.delete(id);
      res.status(200).json({ message: 'Incident supprimé avec succès' });
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la suppression de l'incident", error });
    }
  },

  signalIncident: async (req, res) => {
    const { id } = req.params;
    try {
      if (!id || isNaN(id)) {
        return res.status(400).json({ message: 'ID d\'incident invalide' });
      }
      
      const incident = await Incident.getById(id);
      console.log('Incident récupéré :', incident);
      if (!incident) {
        return res.status(404).json({ message: 'Incident non trouvé' });
      }

      if (!incident.email_responsable || !incident.titre || !incident.description || !incident.gravite) {
        return res.status(400).json({ message: 'Données de l\'incident incomplètes' });
      }

      await incidentController.sendIncidentEmail(incident.email_responsable, incident);
      res.status(200).json({ message: 'Email de signalement envoyé avec succès.' });
    } catch (error) {
      console.error('Erreur lors de l\'envoi de l\'email de signalement :', error);
      res.status(500).json({ message: 'Erreur lors de l\'envoi de l\'email de signalement', error: error.message });
    }
  },
};

module.exports = incidentController;