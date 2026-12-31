const mongoose = require('mongoose');

const canvasSchema = new mongoose.Schema(
  {
    owner: { type: String, index: true },
    title: String,
    visibility: { type: String, enum: ['private', 'public'] },
    members: [
      { _id: false, user: { type: String, index: true }, role: String },
    ],
    invites: [{ _id: false, digest: String, role: String, expires: Date }],
    versions: [
      {
        _id: false,
        id: String,
        title: String,
        date: Date,
        revision: Number,
        nodes: Array,
        edges: Array,
      },
    ],
    canvasId: {
      type: String,
      required: true,
      unique: true,
    },
    revision: {
      type: Number,
      default: 0,
    },
    nodes: {
      type: Array,
      default: [],
    },
    edges: {
      type: Array,
      default: [],
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Canvas', canvasSchema);
