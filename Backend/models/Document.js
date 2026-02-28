
import mongoose from 'mongoose';

const chunkSchema = new mongoose.Schema({
  text:      { type: String, required: true },
  embedding: { type: [Number], default: [] },  // Vector embedding
  chunkIndex:{ type: Number, required: true },
  metadata:  { type: Object, default: {} }
});

const documentSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:    { type: String, required: true },
  content:  { type: String, required: true },
  chunks:   [chunkSchema],
  fileType: { type: String, enum: ['pdf', 'txt', 'manual'], default: 'manual' },
  fileName: { type: String, default: '' },
  createdAt:{ type: Date, default: Date.now }
});

export default mongoose.model('Document', documentSchema);
