const userRouter  = require('./modules/auth/auth.routes');
const teamRouter = require('./modules/teams/teams.routes');
const projectRouter = require('./modules/projects/projects.route');
const taskRouter = require('./modules/tasks/tasks.route');
const commentRouter = require('./modules/comment/comment.route');
const notificationRoute= require('./modules/notifications/notification.routes');
const activityRoute = require('./modules/activities/activity.routes');
const dashboardRoute = require('./modules/dashboard/dashboard.routes');
const errorMiddleware = require('./middleware/error.middleware');
const express = require('express');

const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());
app.use('/api/v1/auth', userRouter);
app.use('/api/v1/teams',teamRouter);
app.use('/api/v1/projects', projectRouter);
app.use('/api/v1/tasks', taskRouter);
app.use('/api/v1/comments',commentRouter);
app.use('/api/v1/notifications', notificationRoute);
app.use('/api/v1/activities',activityRoute);
app.use('/api/v1/dashboard', dashboardRoute);

app.use(errorMiddleware);

module.exports = app;