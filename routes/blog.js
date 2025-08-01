const express = require('express');
const router = express.Router();
const mongoose = require('mongoose'); 
const Post = require('../models/Post');
const multer = require('multer');
const path = require('path');
const ImageKit = require('imagekit');
const dotenv = require('dotenv');
const methodOverride = require('method-override');
 

dotenv.config();

// Configure ImageKit
const imagekit = new ImageKit({
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT
});

// Middleware to check if user is logged in
function isLoggedIn(req, res, next) {
    if (req.isAuthenticated()) {
        return next();
    }
    req.flash('error', 'You must be logged in to do that!');
    res.redirect('/login');
}

// Multer for image upload - we'll use memory storage to get a buffer
const upload = multer({ storage: multer.memoryStorage() });

// --- Blog Routes ---

// CREATE - New post form
router.get('/new', isLoggedIn, (req, res) => {
    res.render('new');
});

// CREATE - Post a new blog
router.post('/', isLoggedIn, upload.single('image'), async (req, res) => {
    try {
        const { title, description, content } = req.body;
        
        if (!req.file) {
            req.flash('error', 'Please upload an image.');
            return res.redirect('/blog/new');
        }

        const uploadedImage = await imagekit.upload({
            file: req.file.buffer,
            fileName: `${Date.now()}-${req.file.originalname}`,
            folder: '/blog-images'
        });
        
        const author = {
            id: req.user._id,
            username: req.user.username
        };
        const newPost = new Post({ 
            title, 
            description, 
            content, 
            author, 
            image: uploadedImage.url
        });
        await newPost.save();
        req.flash('success', 'New blog post created!');
        res.redirect('/');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to create post. ' + err.message);
        res.redirect('/blog/new');
    }
});

// READ - Show a specific post
router.get('/:id', async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) {
            req.flash('error', 'Post not found.');
            return res.redirect('/');
        }
        res.render('show', { post });
    } catch (err) {
        console.error(err);
        req.flash('error', 'Post not found.');
        res.redirect('/');
    }
});

// UPDATE - Edit form
router.get('/:id/edit', isLoggedIn, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post || !post.author.id.equals(req.user._id)) {
            req.flash('error', 'You are not authorized to edit this post.');
            return res.redirect('back');
        }
        res.render('edit', { post });
    } catch (err) {
        req.flash('error', 'Post not found.');
        res.redirect('/');
    }
});

// UPDATE - Submit edit
router.put('/:id', isLoggedIn, upload.single('image'), async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post || !post.author.id.equals(req.user._id)) {
            req.flash('error', 'You are not authorized to edit this post.');
            return res.redirect('back');
        }
        
        const { title, description, content } = req.body;
        const updatedPost = { title, description, content };

        if (req.file) {
            const uploadedImage = await imagekit.upload({
                file: req.file.buffer,
                fileName: `${Date.now()}-${req.file.originalname}`,
                folder: '/blog-images'
            });
            updatedPost.image = uploadedImage.url;
        }

        await Post.findByIdAndUpdate(req.params.id, updatedPost);
        req.flash('success', 'Blog post updated!');
        res.redirect(/blog/`${req.params.id}`);
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to update post. ' + err.message);
        res.redirect('back');
    }
});

// DELETE route
router.delete('/:id', isLoggedIn, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post || !post.author.id.equals(req.user._id)) {
            req.flash('error', 'You are not authorized to delete this post.');
            return res.redirect('back');
        }
        await Post.findByIdAndRemove(req.params.id);
        req.flash('success', 'Blog post deleted!');
        res.redirect('/');
    } catch (err) {
        req.flash('error', 'Failed to delete post.');
        res.redirect('back');
    }
});

module.exports = router;