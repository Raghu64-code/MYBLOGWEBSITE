const express = require('express');
const router = express.Router();
const passport = require('passport');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

// Middleware to check if user is logged in
function isLoggedIn(req, res, next) {
    if (req.isAuthenticated()) {
        return next();
    }
    req.flash('error', 'You must be logged in to do that!');
    res.redirect('/login');
}

// Register
router.get('/register', (req, res) => res.render('register'));
router.post('/register', (req, res) => {
    const {username,password} = req.body;
    const newUser = new User({ username});
    User.register(newUser, password,(err , user) => {
        if(err) {
            console.log(err);
            req.flash('error' , err.message);
            return res.render;
        }
        
    })
        .then(() => {
            req.flash('success', 'Successfully registered! Please login.');
            res.redirect('/login');
        })
        .catch(err => {
            req.flash('error', err.message);
            res.redirect('/register');
        });
});

// Login
router.get('/login', (req, res) => res.render('login'));
router.post('/login', passport.authenticate('local', {
    successRedirect: '/',
    failureRedirect: '/login',
    failureFlash: true
}));

// Logout
router.get('/logout', (req, res, next) => {
    req.logout(err => {
        if (err) { return next(err); }
        req.flash('success', 'Logged out successfully!');
        res.redirect('/');
    });
});

module.exports = router;