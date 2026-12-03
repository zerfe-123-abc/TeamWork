const express = require('express');
const cors = require('cors');

const userRouter = require('./modules/auth/auth.routes');
const teamRouter = require('./modules/teams/teams.routes');
const projectRouter = require('./modules/projects/projects.route');
const taskRouter = require('./modules/tasks/tasks.route');
const commentRouter = require('./modules/comment/comment.route');
const notificationRoute = require('./modules/notifications/notification.routes');
const activityRoute = require('./modules/activities/activity.routes');
const dashboardRoute = require('./modules/dashboard/dashboard.routes');
const errorMiddleware = require('./middleware/error.middleware');

const LOCAL_DEV_ORIGINS = [
    'http://localhost:5173',
    'http://127.0.0.1:5173'
];

const normalizeOrigin = (origin) =>
    typeof origin === 'string' ? origin.trim().replace(/\/+$/, '') : '';

const buildAllowedOrigins = () => {
    const origins = new Set();

    const rawSources = [process.env.CORS_ORIGIN, process.env.FRONTEND_URL];
    for (const source of rawSources) {
        if (typeof source !== 'string' || !source.trim()) {
            continue;
        }

        for (const entry of source.split(',')) {
            const normalized = normalizeOrigin(entry);
            if (!normalized || normalized === '*') {
                continue;
            }
            origins.add(normalized);
        }
    }

    if (process.env.NODE_ENV !== 'production') {
        for (const devOrigin of LOCAL_DEV_ORIGINS) {
            origins.add(devOrigin);
        }
    }

    return origins;
};

const app = express();
const allowedOrigins = buildAllowedOrigins();

app.set('trust proxy', 1);

app.use(
    cors({
        origin(origin, callback) {
            if (!origin) {
                return callback(null, true);
            }

            const normalizedOrigin = normalizeOrigin(origin);
            if (allowedOrigins.has(normalizedOrigin)) {
                return callback(null, true);
            }

            return callback(null, false);
        },
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        optionsSuccessStatus: 204
    })
);

app.use(express.json());

app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        status: 'ok'
    });
});

app.use('/api/v1/auth', userRouter);
app.use('/api/v1/teams', teamRouter);
app.use('/api/v1/projects', projectRouter);
app.use('/api/v1/tasks', taskRouter);
app.use('/api/v1/comments', commentRouter);
app.use('/api/v1/notifications', notificationRoute);
app.use('/api/v1/activities', activityRoute);
app.use('/api/v1/dashboard', dashboardRoute);

app.use(errorMiddleware);

module.exports = app;
