const { poolPromise, sql } = require('../config/db');
const bcrypt = require('bcrypt');

// Classe pour gérer les opérations liées aux comptes utilisateurs
class Compte {
  // Méthode pour créer un nouveau compte utilisateur
  static async createCompte(matricule, nom_utilisateur, email, mot_de_passe, role, site, ajouter_par) {//ajouter utilisateur
    // Établir une connexion à la base de données
    const pool = await poolPromise;
    // Hacher le mot de passe avec bcrypt (10 tours de hachage)
    const hashedPassword = await bcrypt.hash(mot_de_passe, 10);
    // Enregistrer la date actuelle pour la création du compte
    const date_creation = new Date();
    // Définir le statut initial du compte à '0' (inactif)
    let statut = '0';
  
    try {
      // Exécuter la requête SQL pour insérer un nouveau compte
      // .input : pour éviter les injections SQL   
      const result = await pool.request()
        .input('matricule', sql.VarChar, matricule)
        .input('nom_utilisateur', sql.VarChar, nom_utilisateur)
        .input('email', sql.VarChar, email)
        .input('mot_de_passe', sql.VarChar, hashedPassword)
        .input('role', sql.VarChar, role)
        .input('site', sql.VarChar, site)
        .input('date_creation', sql.DateTime, date_creation)
        .input('statut', sql.VarChar, statut)
        .input('ajouter_par', sql.VarChar, ajouter_par)
        .query('INSERT INTO dbo.Compte (matricule, nom_utilisateur, email, mot_de_passe, role, site, date_creation, statut, ajouter_par) OUTPUT INSERTED.id VALUES (@matricule, @nom_utilisateur, @email, @mot_de_passe, @role, @site, @date_creation, @statut, @ajouter_par)');
  
      // Récupérer l'ID du nouveau compte créé
      const newUserId = result.recordset[0].id;
      // Retourner l'ID et un message de succès
      return { id: newUserId, message: "Compte créé avec succès" };
    } catch (error) {
      // Enregistrer l'erreur en cas d'échec
      console.error('Erreur lors de la création du compte:', error.message);
      throw new Error('Erreur lors de la création du compte');
    }
  }


 
 

  

  // Méthode pour rechercher des utilisateurs par email ou nom d'utilisateur
  static async searchUsers(query) {// rechercher contact en discussion
    // Établir une connexion à la base de données
    const pool = await poolPromise;
    try {
      // Rechercher par nom ou email jusqu'à 10 utilisateurs correspondant à la requête
      const result = await pool.request()
        .input('query', sql.NVarChar(255), `%${query}%`)
        .query(`
          SELECT TOP 10 email, nom_utilisateur, matricule, site
          FROM dbo.Compte
          WHERE (email LIKE @query OR nom_utilisateur LIKE @query)
            AND statut = 1
          ORDER BY nom_utilisateur
        `);
      // Retourner les résultats trouvés
      return result.recordset;
    } catch (error) {
      throw error;
    }
  }

  // Méthode pour trouver un utilisateur par son email
  static async findByEmail(email) { // (login)
    // Établir une connexion à la base de données
    const pool = await poolPromise;
    try {
      // Rechercher un utilisateur par son email
      const result = await pool.request()
        .input('email', sql.NVarChar(255), email)
        .query('SELECT * FROM dbo.Compte WHERE email = @email');
      
      // Retourner le premier résultat ou null si aucun utilisateur n'est trouvé
      return result.recordset.length > 0 ? result.recordset[0] : null;
    } catch (error) {
      // Enregistrer l'erreur
      console.error('Error in findByEmail:', error);
      throw error;
    }
  }

  // Méthode pour mettre à jour le statut d'un compte
  static async updateStatus(id, statut) { // activer /désactiver compte
    try {
      // Établir une connexion à la base de données
      const pool = await poolPromise;
      // Mettre à jour le statut du compte spécifié par l'ID
      await pool.request()
        .input('id', sql.Int, id)
        .input('statut', sql.VarChar, statut)
        .query('UPDATE dbo.Compte SET statut = @statut WHERE id = @id');
    } catch (error) {
      // Enregistrer l'erreur
      console.error('Erreur lors de la mise à jour du statut:', error.message);
      throw error;
    }
  }

 // Mettre à jour un utilisateur 
 static async updateUser(id, updateData) { //modifier utilisateur
  try {
    const pool = await poolPromise;
    const request = pool.request()//crée un nouvel objet de requête à partir du pool de connexions.
      .input('id', sql.Int, id)
      .input('matricule', sql.VarChar, updateData.matricule)
      .input('nom_utilisateur', sql.VarChar, updateData.nom_utilisateur)
      .input('email', sql.VarChar, updateData.email)
      .input('role', sql.VarChar, updateData.role)
      .input('site', sql.VarChar, updateData.site);

      let query = "UPDATE dbo.Compte SET matricule = @matricule, nom_utilisateur = @nom_utilisateur, email = @email, role = @role, site = @site WHERE id = @id";

    const result = await request.query(query);
    return result.rowsAffected[0] > 0;
  } catch (error) {
    console.error('Erreur dans updateUser:', error);
    throw error;
  }
}

 // Mettre à jour profil
 static async updateAccount(id, updateData) { //modifier utilisateur
  try {
    const pool = await poolPromise;
    const request = pool.request()//crée un nouvel objet de requête à partir du pool de connexions.
      .input('id', sql.Int, id)
      .input('matricule', sql.VarChar, updateData.matricule)
      .input('nom_utilisateur', sql.VarChar, updateData.nom_utilisateur)
      .input('email', sql.VarChar, updateData.email)
      .input('site', sql.VarChar, updateData.site)
      .input('mot_de_passe', sql.VarChar, updateData.mot_de_passe);

      let query = "UPDATE dbo.Compte SET matricule = @matricule, nom_utilisateur = @nom_utilisateur, email = @email, site = @site, mot_de_passe=@mot_de_passe WHERE id = @id";

    const result = await request.query(query);
    return result.rowsAffected[0] > 0;
  } catch (error) {
    console.error('Erreur dans updateUser:', error);
    throw error;
  }
}


// Supprimer un utilisateur (déplacé depuis deleteUser du controller)
static async deleteUser(id) {
  try {
    const pool = await poolPromise;
    const result = await pool.request()//crée un nouvel objet de requête à partir du pool de connexions.
      .input('id', sql.Int, id)
      .query('DELETE FROM dbo.Compte WHERE id = @id');
    return result.rowsAffected[0] > 0;
  } catch (error) {
    console.error('Erreur lors de la suppression du compte:', error.message);
    throw error;
  }
}

// Récupérer tous les utilisateurs 
static async getUsers(dateDeCreation) {
  try {
    const pool = await poolPromise;
    let query = 'SELECT * FROM dbo.Compte';
    if (dateDeCreation) {
      query += ' WHERE date_creation >= @dateDeCreation';
    }

    const result = await pool.request()
      .input('dateDeCreation', sql.DateTime, dateDeCreation)
      .query(query);
    return result.recordset;
  } catch (error) {
    console.error('Erreur lors de la récupération des utilisateurs:', error.message);
    throw error;
  }
}


// Activer un utilisateur
static async activateUser(id) {
  try {
    const pool = await poolPromise;
    await pool.request()//crée un nouvel objet de requête à partir du pool de connexions.
      .input('id', sql.Int, id)
      .input('statut', sql.Int, 1)
      .query('UPDATE dbo.Compte SET statut = @statut, raison_desactivation = NULL WHERE id = @id');
    return true;
  } catch (error) {
    console.error('Erreur lors de l\'activation du compte:', error.message);
    throw error;
  }
}

// Désactiver un utilisateur
static async deactivateUser(id, reason) {
  try {
    const pool = await poolPromise;
    await pool.request()//crée un nouvel objet de requête à partir du pool de connexions.
      .input('id', sql.Int, id)
      .input('statut', sql.Int, 2)
      .input('raison_desactivation', sql.VarChar, reason)
      .query('UPDATE dbo.Compte SET statut = @statut, raison_desactivation = @raison_desactivation WHERE id = @id');
    return true;
  } catch (error) {
    console.error('Erreur lors de la désactivation:', error.message);
    throw error;
  }
}

// Récupérer le nombre de comptes en attente
static async getPendingCount() {
  try {
    const pool = await poolPromise;
    const result = await pool.request()//crée un nouvel objet de requête à partir du pool de connexions.
      .query('SELECT COUNT(*) AS pendingCount FROM dbo.Compte WHERE statut = 0');
    return result.recordset[0].pendingCount;
  } catch (error) {
    console.error('Erreur lors de la récupération du nombre de comptes en attente:', error.message);
    throw error;
  }
}

 // Méthode statique asynchrone pour mettre à jour le token de réinitialisation du mot de passe dans la base de données
static async updateResetToken(id, resetToken, resetTokenExpiry) {
  // Paramètres :
  // - id : Identifiant unique de l'utilisateur concerné
  // - resetToken : Token de réinitialisation du mot de passe
  // - resetTokenExpiry : Date et heure d'expiration du token

  try {
    // Attente de la connexion au pool de connexions SQL Server
    const pool = await poolPromise;

    // Création d'un nouvel objet de requête à partir du pool de connexions
    // Mise à jour des champs resetToken et resetTokenExpiry dans la table Compte
    await pool.request()
      // Liaison des paramètres d'entrée avec leurs types SQL correspondants
      .input('id', sql.Int, id) // Identifiant de l'utilisateur 
      .input('resetToken', sql.VarChar, resetToken) // Token de réinitialisation 
      .input('resetTokenExpiry', sql.DateTime, resetTokenExpiry) // Date d'expiration du token 
      // Exécution de la requête SQL pour mettre à jour la table Compte
      .query('UPDATE dbo.Compte SET resetToken = @resetToken, resetTokenExpiry = @resetTokenExpiry WHERE id = @id');

  } catch (error) {
    // Affichage du message d'erreur dans la console
    console.error('Erreur lors de la mise à jour du token de réinitialisation:', error.message);
    // Relance de l'erreur pour permettre une gestion ultérieure
    throw error;
  }
}

  // Méthode pour trouver un utilisateur par son token de réinitialisation
  static async findByResetToken(resetToken) {
    try {
      // Établir une connexion à la base de données
      const pool = await poolPromise;
      // Rechercher un utilisateur par son token de réinitialisation
      const result = await pool.request()
        .input('resetToken', sql.VarChar, resetToken)
        .query('SELECT * FROM dbo.Compte WHERE resetToken = @resetToken');

      // Retourner le premier résultat ou null si aucun utilisateur n'est trouvé
      return result.recordset.length > 0 ? result.recordset[0] : null;
    } catch (error) {
      // Enregistrer l'erreur
      console.error('Erreur lors de la récupération du compte par token:', error.message);
      throw error;
    }
  }

  // Méthode pour trouver un utilisateur par son ID
  static async findById(id) {
    try {
      // Établir une connexion à la base de données
      const pool = await poolPromise;
      // Rechercher un utilisateur par son ID
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query('SELECT * FROM dbo.Compte WHERE id = @id');
  
      // Retourner le premier résultat ou null si aucun utilisateur n'est trouvé
      return result.recordset.length > 0 ? result.recordset[0] : null;
    } catch (error) {
      // Enregistrer l'erreur
      console.error('Erreur lors de la récupération du compte par ID:', error.message);
      throw error;
    }
  }

  // Méthode pour mettre à jour le mot de passe d'un utilisateur
  static async updatePassword(id, hashedPassword) {
    try {
      // Établir une connexion à la base de données
      const pool = await poolPromise;
      // Mettre à jour le mot de passe et supprimer les tokens de réinitialisation
      await pool.request()
        .input('id', sql.Int, id)
        .input('hashedPassword', sql.VarChar, hashedPassword)
        .query('UPDATE dbo.Compte SET mot_de_passe = @hashedPassword, resetToken = NULL, resetTokenExpiry = NULL WHERE id = @id');
    } catch (error) {
      // Enregistrer l'erreur
      console.error('Erreur lors de la mise à jour du mot de passe:', error.message);
      throw error;
    }
  }

  // Méthode pour supprimer le token de réinitialisation
  static async clearResetToken(id) {
    try {
      // Établir une connexion à la base de données
      const pool = await poolPromise;
      // Supprimer le token de réinitialisation et sa date d'expiration
      await pool.request()
        .input('id', sql.Int, id)
        .query('UPDATE dbo.Compte SET resetToken = NULL, resetTokenExpiry = NULL WHERE id = @id');
    } catch (error) {
      // Enregistrer l'erreur
      console.error('Erreur lors de la suppression du token de réinitialisation:', error.message);
      throw error;
    }
  }

  // Méthode pour vérifier si un matricule ou un email existe déjà
  static async checkExistingUser(matricule, email) {//modifier utillisateur, ajouter utilisateur, modifier profil, créer compte
    try {
      // Établir une connexion à la base de données
      const pool = await poolPromise;
      // Vérifier l'existence du matricule et de l'email
      const result = await pool.request()
        .input('matricule', sql.VarChar, matricule)
        .input('email', sql.VarChar, email)
        .query(`
          SELECT 
            CASE WHEN EXISTS (SELECT 1 FROM dbo.Compte WHERE matricule = @matricule) THEN 1 ELSE 0 END AS matriculeExists,
            CASE WHEN EXISTS (SELECT 1 FROM dbo.Compte WHERE email = @email) THEN 1 ELSE 0 END AS emailExists
        `);

      // Retourner un objet indiquant si le matricule et l'email existent
      return {
        matriculeExists: result.recordset[0].matriculeExists === 1,
        emailExists: result.recordset[0].emailExists === 1
      };
    } catch (error) {
      // Enregistrer l'erreur
      console.error('Erreur lors de la vérification:', error);
      throw error;
    }
  }
  static async updateLastLogin(email) {
    try {
      const pool = await poolPromise;
      const currentDate = new Date();
      await pool.request()
        .input('email', sql.VarChar, email)
        .input('lastLogin', sql.DateTime, currentDate)
        .query('UPDATE dbo.Compte SET lastLogin = @lastLogin WHERE email = @email');
    } catch (error) {
      console.error('Erreur lors de la mise à jour de lastLogin:', {
        id,
        error: error.message,
        stack: error.stack
      });
      throw error;
    }
  }
}

// Exporter la classe pour utilisation dans d'autres modules
module.exports = Compte;