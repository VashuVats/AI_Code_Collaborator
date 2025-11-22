import { Router } from 'express';
import { body } from 'express-validator';
import * as projectController from '../controllers/project.controller.js';
import * as authMiddleWare from '../middleware/auth.middleware.js';
import { validateFileTreeMiddleware } from '../middleware/validation.middleware.js';
import rateLimiter from '../middleware/rateLimiter.middleware.js';

const router = Router();

router.post('/create',
    authMiddleWare.authUser,
    body('name').isString().withMessage('Project name is required').bail()
        .isLength({ min: 1, max: 50 }).withMessage('Project name must be between 1 and 50 characters'),
    projectController.createProject
);


router.get('/all',
    authMiddleWare.authUser,
    projectController.getAllProject
)

router.put('/add-user',
    authMiddleWare.authUser,
    body('projectId').isString().withMessage('Project ID is required'),
    body('users').isArray({ min: 1 }).withMessage('Users must be an array of strings').bail()
        .custom((users) => users.every(user => typeof user === 'string')).withMessage('Each user must be a string'),
    projectController.addUserToProject
)

router.get('/get-project/:projectId',
    authMiddleWare.authUser,
    projectController.getProjectById
)

router.put('/update-file-tree',
    authMiddleWare.authUser,
    rateLimiter({ windowMs: 60 * 1000, max: 30, message: 'Too many file updates, please slow down.' }),
    body('projectId').isString().withMessage('Project ID is required'),
    body('fileTree').isObject().withMessage('File tree is required'),
    validateFileTreeMiddleware,
    projectController.updateFileTree
)

router.post('/add-message',
    authMiddleWare.authUser,
    body('projectId').isString().withMessage('Project ID is required'),
    body('message').isString().withMessage('Message is required'),
    body('sender').isObject().withMessage('Sender is required'),
    projectController.addMessageController
)


export default router;