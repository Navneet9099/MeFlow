import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  photoURL: {
    type: String,
    default: ''
  },
  firebaseUID: {
    type: String,
    required: true,
    unique: true
  },
  orgIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    default: []
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const User = mongoose.model('User', UserSchema);
export default User;
