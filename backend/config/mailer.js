const nodemailer = require('nodemailer');
require('dotenv').config();
// Configuration du transporteur (Gmail dans cet exemple)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER, // Utilisez la variable d'environnement
    pass: process.env.EMAIL_PASSWORD, // Utilisez la variable d'environnement
  },
});

const sendEmail = async (to, subject, html) => {
  try {
    // Options de l'email
    const mailOptions = {
      from: process.env.EMAIL_USER, // Utilisez la variable d'environnement
      to,
      subject,
      html,
    };

    // Envoyer l'email
    await transporter.sendMail(mailOptions);
    console.log('Email envoyé avec succès');
  } catch (error) {
    console.error('Erreur lors de l\'envoi de l\'email:', error);
    throw error; // Propager l'erreur pour la gérer ailleurs
  }
};

module.exports = sendEmail;