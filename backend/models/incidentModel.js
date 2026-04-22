// Importation des dépendances nécessaires pour la connexion à la base de données
const { poolPromise, sql } = require('../config/db');

// Définition de la classe Incident pour gérer les opérations sur les incidents
class Incident {
  // Méthode statique pour ajouter un nouvel incident dans la base de données
  
    static async create(titre, description, gravite, email_responsable, categorie, cree_par) {
      try {
        const pool = await poolPromise;
        const request = pool.request();
        request.input('titre', sql.VarChar, titre);
        request.input('description', sql.Text, description);
        request.input('gravite', sql.VarChar, gravite);
        request.input('email_responsable', sql.VarChar, email_responsable);
        request.input('categorie', sql.VarChar, categorie);
        request.input('cree_par', sql.VarChar, cree_par);
  
        const result = await request.query(`
          INSERT INTO dbo.incident (titre, description, gravite, email_responsable, categorie, cree_par)
          OUTPUT INSERTED.id
          VALUES (@titre, @description, @gravite, @email_responsable, @categorie, @cree_par)
        `);
        return result.recordset[0].id;
      } catch (error) {
        console.error('Erreur dans Incident.create:', error);
        throw error;
      }
    }

  // Méthode statique pour récupérer tous les incidents
  static async getAll() {
    try {
      // Obtenir une connexion à la base de données via le pool de connexions
      const pool = await poolPromise;
      
      // Exécuter une requête SQL pour sélectionner tous les incidents, triés par date de création (du plus récent au plus ancien)
      const result = await pool.request().query('SELECT * FROM dbo.incident ORDER BY date_creation DESC');
      
      // Retourner les résultats sous forme de tableau d'objets
      return result.recordset;
    } catch (error) {
      // Journaliser l'erreur en cas d'échec de la requête
      console.error("Erreur lors de la récupération des incidents:", error);
      throw error;
    }
  }


 // Récupérer le nombre total d'incidents
static async getCount() {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT COUNT(*) AS count FROM dbo.incident');
    return result.recordset[0].count;
  } catch (error) {
    console.error("Erreur lors de la récupération du nombre d'incidents:", error);
    throw error;
  }
}

  // Méthode statique pour récupérer un incident spécifique par son ID
  static async getById(id) {
    // Obtenir une connexion à la base de données via le pool de connexions
    const pool = await poolPromise;
    // Créer une requête SQL
    const request = pool.request();
    // Définir le paramètre d'entrée pour l'ID avec le type SQL
    request.input('id', sql.Int, id);

    // Exécuter une requête SQL pour sélectionner l'incident correspondant à l'ID
    const result = await request.query('SELECT * FROM dbo.incident WHERE id = @id');
    // Retourner le premier enregistrement (l'incident) trouvé
    return result.recordset[0];
  }

  // Méthode statique pour récupérer un incident spécifique par son titre
  static async getByTitle(titre) {
    // Obtenir une connexion à la base de données via le pool de connexions
    const pool = await poolPromise;
    // Créer une requête SQL
    const request = pool.request();
    // Définir le paramètre d'entrée pour le titre avec le type SQL
    request.input('titre', sql.VarChar, titre);

    // Exécuter une requête SQL pour sélectionner l'incident correspondant au titre
    const result = await request.query('SELECT * FROM dbo.incident WHERE titre = @titre');
    // Retourner le premier enregistrement (l'incident) trouvé
    return result.recordset[0];
  }

  // Méthode statique pour modifier un incident existant
  static async update(id, titre, description, gravite, email_responsable) {
    // Obtenir une connexion à la base de données via le pool de connexions
    const pool = await poolPromise;
    // Créer une requête SQL
    const request = pool.request();
    // Définir les paramètres d'entrée pour la requête avec leurs types SQL
    request.input('id', sql.Int, id);
    request.input('titre', sql.VarChar, titre);
    request.input('description', sql.Text, description);
    request.input('gravite', sql.VarChar, gravite);
    request.input('email_responsable', sql.VarChar, email_responsable);

    // Exécuter une requête SQL pour mettre à jour les champs de l'incident correspondant à l'ID
    await request.query(`
      UPDATE dbo.incident
      SET titre = @titre, 
          description = @description, 
          gravite = @gravite, 
          email_responsable = @email_responsable
      WHERE id = @id
    `);
  }

  // Méthode statique pour supprimer un incident par son ID
  static async delete(id) {
    // Obtenir une connexion à la base de données via le pool de connexions
    const pool = await poolPromise;
    // Créer une requête SQL
    const request = pool.request();
    // Définir le paramètre d'entrée pour l'ID avec le type SQL
    request.input('id', sql.Int, id);
    // Exécuter une requête SQL pour supprimer l'incident correspondant à l'ID
    await request.query('DELETE FROM dbo.incident WHERE id = @id');
  }
}

// Exporter la classe Incident pour qu'elle puisse être utilisée ailleurs
module.exports = Incident;