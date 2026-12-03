require('dotenv').config();

const dns = require('node:dns');
const connectDB = require('./config/db');
const app = require('./app');

const validateRequiredEnv = () => {
    const requiredVars = ['MONGO_URI', 'JWT_SECRET'];
    if (process.env.NODE_ENV === 'production') {
        requiredVars.push('FRONTEND_URL');
    }

    const missingVars = requiredVars.filter((varName) => {
        const value = process.env[varName];
        return typeof value !== 'string' || !value.trim();
    });

    if (missingVars.length > 0) {
        console.error(
            `Missing required environment variables: ${missingVars.join(', ')}`
        );
        process.exit(1);
    }
};

const configureOptionalDns = () => {
    const rawServers = process.env.DNS_SERVERS;
    if (typeof rawServers !== 'string' || !rawServers.trim()) {
        return;
    }

    const servers = rawServers
        .split(',')
        .map((server) => server.trim())
        .filter(Boolean);

    if (servers.length > 0) {
        dns.setServers(servers);
    }
};

const PORT = process.env.PORT || 3500;

const startServer = async () => {
    validateRequiredEnv();
    configureOptionalDns();

    await connectDB();

    app.listen(PORT, () => {
        console.log(`server is running on port ${PORT}`);
    });
};

startServer();
