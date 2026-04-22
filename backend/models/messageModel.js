const sql = require('mssql');
const { poolPromise } = require('../config/db');

class Message {
  // Obtenir les contacts récents d'un utilisateur
  static async getRecentContacts(userEmail) {
    const pool = await poolPromise;
    try {
      const result = await pool.request()
        .input('userEmail', sql.NVarChar(255), userEmail)
        .query(`
          SELECT DISTINCT 
            CASE 
              WHEN sender = @userEmail THEN receiver 
              ELSE sender 
            END AS contact_email,
            CONVERT(VARCHAR, MAX(date), 126) AS last_message_date
          FROM [LEPS_REPLICATION].[dbo].[Messages]
          WHERE (sender = @userEmail OR receiver = @userEmail) 
            AND is_deleted = 0
            AND (deleted_by_sender IS NULL OR deleted_by_sender != @userEmail)
            AND (deleted_by_receiver IS NULL OR deleted_by_receiver != @userEmail)
          GROUP BY 
            CASE 
              WHEN sender = @userEmail THEN receiver 
              ELSE sender 
            END
          ORDER BY last_message_date DESC
        `);
/* - Selection les differents addrese email de receiver(je suis sender),
et les differents address mail des sender(je suis le receiver)
- Filtre les messages où l’utilisateur est soit sender, soit le receiver.
- les messages supprime d'une seul part, et supprimé par sender (c'est pas moi), 
supprimé par le reciever (c'est pas moi)
- Groupe les messages par receiver (je suis sender)ou sender(je suis receiver)
- select : pour recupére les addreses de contact
- where : recuperer les messages
*/
      console.log(`Contacts récupérés pour ${userEmail}:`, result.recordset);
      return result.recordset.map(contact => ({
        ...contact,
        last_message_date: contact.last_message_date ? new Date(contact.last_message_date) : new Date()
      }));
    } catch (error) {
      console.error('Erreur dans getRecentContacts:', error);
      throw error;
    }
  }


  
  // Créer un nouveau message
  static async createMessage(sender, receiver, message) {
    const pool = await poolPromise;
    try {
      const result = await pool.request()
        .input('sender', sql.NVarChar(255), sender)
        .input('receiver', sql.NVarChar(255), receiver)
        .input('message', sql.NVarChar(sql.MAX), message)
        .query(`
          INSERT INTO [LEPS_REPLICATION].[dbo].[Messages] 
          (sender, receiver, message, date, is_deleted)
          OUTPUT inserted.id, inserted.sender, inserted.receiver, inserted.message, 
                 CONVERT(VARCHAR, inserted.date, 126) AS date
          VALUES (@sender, @receiver, @message, GETDATE(), 0)
        `);

      const newMessage = result.recordset[0];
      console.log(`Message créé ${newMessage.id} de ${sender} à ${receiver}`);
      return {
        ...newMessage,
        date: newMessage.date ? new Date(newMessage.date) : new Date()
      };
    } catch (error) {
      console.error('Erreur création message:', error);
      throw error;
    }
  }

  // Obtenir les messages entre deux utilisateurs
  static async getMessagesBetweenUsers(user1, user2, requestingUserEmail) {
    const pool = await poolPromise;
    try {
      const result = await pool.request()
        .input('user1', sql.NVarChar(255), user1)
        .input('user2', sql.NVarChar(255), user2)
        .input('requestingUserEmail', sql.NVarChar(255), requestingUserEmail)
        .query(`
          SELECT 
            id, sender, receiver, message, 
            CONVERT(VARCHAR, date, 126) AS date, 
            is_deleted
          FROM [LEPS_REPLICATION].[dbo].[Messages]
          WHERE ((sender = @user1 AND receiver = @user2) OR
                 (sender = @user2 AND receiver = @user1))
            AND is_deleted = 0
            AND (deleted_by_sender IS NULL OR deleted_by_sender != @requestingUserEmail)
            AND (deleted_by_receiver IS NULL OR deleted_by_receiver != @requestingUserEmail)
          ORDER BY date ASC
        `);
  
      console.log(`Messages récupérés entre ${user1} et ${user2} pour ${requestingUserEmail}:`, result.recordset.length);
      return result.recordset.map(msg => ({
        ...msg,
        date: msg.date ? new Date(msg.date) : null,
       
      }));
    } catch (error) {
      console.error('Erreur récupération messages:', error);
      throw error;
    }
  }

  // Supprimer une conversation
  static async deleteConversation(user1, user2) {
    const pool = await poolPromise;
    try {
      const updateResult = await pool.request()
        .input('user1', sql.NVarChar(255), user1)
        .input('user2', sql.NVarChar(255), user2)
        .query(`
          UPDATE [LEPS_REPLICATION].[dbo].[Messages]
          SET deleted_by_sender = CASE 
              WHEN sender = @user1 THEN @user1 
              ELSE deleted_by_sender 
            END,
            deleted_by_receiver = CASE 
              WHEN receiver = @user1 THEN @user1 
              ELSE deleted_by_receiver 
            END,
            deleted_at = GETDATE()
          WHERE ((sender = @user1 AND receiver = @user2) OR
                 (sender = @user2 AND receiver = @user1))
            AND is_deleted = 0
            AND ((sender = @user1 AND deleted_by_sender IS NULL) OR
                 (receiver = @user1 AND deleted_by_receiver IS NULL))
        `);

        /*Si l'expéditeur du message (sender) est user1, alors deleted_by_sender est défini à user1(utilisateur connecté) (indiquant que user1 a supprimé le message de son côté).
Sinon, la valeur actuelle de deleted_by_sender est conservée.*/

      const deleteResult = await pool.request()
        .input('user1', sql.NVarChar(255), user1)
        .input('user2', sql.NVarChar(255), user2)
        .query(`
          UPDATE [LEPS_REPLICATION].[dbo].[Messages]
          SET is_deleted = 1
          WHERE ((sender = @user1 AND receiver = @user2) OR
                 (sender = @user2 AND receiver = @user1))
            AND is_deleted = 0
            AND deleted_by_sender IS NOT NULL
            AND deleted_by_receiver IS NOT NULL
        `);

      console.log(`Messages marqués comme supprimés pour ${user1}:`, updateResult.rowsAffected[0]);
      console.log(`Messages définitivement supprimés (les deux utilisateurs):`, deleteResult.rowsAffected[0]);

      return updateResult.rowsAffected[0] + deleteResult.rowsAffected[0];
    } catch (error) {
      console.error('Erreur suppression conversation:', error);
      throw error;
    }
  }

  // Supprimer un message
  static async deleteMessage(messageId, requestingUserEmail) {
    const pool = await poolPromise;
    try {
      const checkResult = await pool.request()
        .input('id', sql.Int, messageId)
        .query('SELECT sender, receiver FROM [LEPS_REPLICATION].[dbo].[Messages] WHERE id = @id');

      if (checkResult.recordset.length === 0) {
        throw new Error("Message non trouvé");
      }

      const { sender, receiver } = checkResult.recordset[0];

      if (sender !== requestingUserEmail) {
        throw new Error("Seul l'expéditeur peut supprimer ce message");
      }

      await pool.request()
        .input('id', sql.Int, messageId)
        .input('deleted_by_sender', sql.NVarChar(255), requestingUserEmail)
        .query(`
          UPDATE [LEPS_REPLICATION].[dbo].[Messages] 
          SET deleted_by_sender = @deleted_by_sender,
              deleted_at = GETDATE()
          WHERE id = @id
        `);

      await pool.request()
        .input('id', sql.Int, messageId)
        .query(`
          UPDATE [LEPS_REPLICATION].[dbo].[Messages]
          SET is_deleted = 1
          WHERE id = @id
            AND deleted_by_sender IS NOT NULL
            AND deleted_by_receiver IS NOT NULL
        `);

      return { success: true, sender, receiver };
    } catch (error) {
      console.error('Erreur suppression message:', error);
      throw error;
    }
  }

  // Rechercher des utilisateurs
  static async searchUsers(query, userEmail) {
    const pool = await poolPromise;
    try {
      const result = await pool.request()
        .input('query', sql.NVarChar(255), `%${query}%`)
        .input('userEmail', sql.NVarChar(255), userEmail)
        .query(`
          SELECT email, nom_utilisateur, matricule, site
          FROM [LEPS_REPLICATION].[dbo].[Compte]
          WHERE (email LIKE @query OR nom_utilisateur LIKE @query OR matricule LIKE @query)
            AND email != @userEmail
            AND statut = 1
        `);

      return result.recordset;
    } catch (error) {
      console.error('Erreur recherche utilisateurs:', error);
      throw error;
    }
  }
}

module.exports = Message;