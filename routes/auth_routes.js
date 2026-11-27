const express = require('express');
const router = express.Router();
const SHA1 = require('sha1');
var db = require('../utils/db');
const { error } = require('winston');
const { generateToken } = require('../utils/jwt');



module.export = router;