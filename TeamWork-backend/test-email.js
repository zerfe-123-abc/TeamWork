const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user:'rahelgedefaw6@gmail.com',
        pass:'prpt suvj icwn lfzt'
    }
});

const mailOptions = {
    from:'rahelgedefaw6@gmail.com',
    to:'zerfe1221@gmail.com',
    subject:'Test team work email',
    text:'if you are reading this the emial is working'
}

const testSend = async () => {
    try{
        const info = await transporter.sendMail(mailOptions);
    }catch(error){
         console.log("faild to send", error)
    }
}

testSend();