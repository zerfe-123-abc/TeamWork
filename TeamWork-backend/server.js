require('dotenv').config();

const dns  = require('node:dns');
const connectDB = require('./config/db');
const app = require('./app');

dns.setServers([
    '1.1.1.1',
    '8.8.8.8'
]);
const PORT = process.env.PORT || 3500;

const startServer = async () => {

    await connectDB();

    app.listen(PORT, () => {
        console.log(`server is running on port ${PORT}`)
    })

}
startServer();

