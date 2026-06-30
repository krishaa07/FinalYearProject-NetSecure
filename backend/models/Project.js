



// Backend model for saving user-created network topology projects into MongoDB



//Imports the Mongoose library, which is an ODM (Object Data Modeling) 
const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: [true, 'Project name is required'],
    trim: true,
  },
  savedAt: {
    type: Number,
    default: () => Date.now(),
  },
  devices: {
    type: Array,
    default: [],
  },
  lines: {
    type: Array,
    default: [],
  },
  segments: {
    type: Array,
    default: [],
  },
  score: {
    type: Number,
    default: 0,
  },
  securityResult: {
    type: Object,
    default: null,
  },
  deviceCount: {
    type: Number,
    default: 0,
  },
  lineCount: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Project', projectSchema);