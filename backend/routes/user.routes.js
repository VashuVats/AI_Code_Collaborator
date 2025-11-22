import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { body } from 'express-validator';
import * as authMiddleware from '../middleware/auth.middleware.js';
import rateLimiter from '../middleware/rateLimiter.middleware.js';

const router = Router();

router.post('/register',
    rateLimiter({ windowMs: 60 * 60 * 1000, max: 5, message: 'Too many registration attempts, please try again later.' }),
    body('email').isEmail().withMessage('Email must be a valid email address'),
    body('password')
        .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    userController.createUserController);

router.post('/login',
    rateLimiter({ windowMs: 15 * 60 * 1000, max: 10, message: 'Too many login attempts, please try again later.' }),
    body('email').isEmail().withMessage('Email must be a valid email address'),
    body('password').notEmpty().withMessage('Password is required'),
    userController.loginController);

router.get('/profile', authMiddleware.authUser, userController.profileController);


router.get('/logout', authMiddleware.authUser, userController.logoutController);


router.get('/all', authMiddleware.authUser, userController.getAllUsersController);


export default router;


