const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service:'gmail',
    auth:{
        user:process.env.EMAIL_USER,
        pass:process.env.EMAIL_PASS
    }
});

const sendInvitationEmail = async (toEmail, teamName, inviteCode) =>{
    const inviteLink = `http://localhost:5173/join?code=${inviteCode}`;

    const mailOption = {
        from: process.env.EMAIL_USER,
        to: toEmail,
        subject:`You are invited to join team "${teamName}"`,
        html: `
      <h2>You are invited!</h2>
      <p>You have been invited to join the team <b>${teamName}</b>.</p>
      <p>Click the link below to accept your invitation:</p>
      <a href="${inviteLink}" style="padding: 10px 20px; background-color: #4f46e5; color: white; text-decoration: none; border-radius: 5px;">Join Team</a>
      <p>Or manually enter this code on the join page: <b>${inviteCode}</b></p>
      <p>This link expires in 24 hours.</p>
    `,
    }

    await transporter.sendMail(mailOption);

}

module.exports ={ sendInvitationEmail }
