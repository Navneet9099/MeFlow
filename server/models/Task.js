import mongoose from 'mongoose';

const TaskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  priority: {
    type: String,
    enum: ['high', 'medium', 'low'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['todo', 'inprogress', 'review', 'done'],
    default: 'todo'
  },
  deadline: {
    type: Date,
    required: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  orgId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    default: null
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subtasks: [{
    title: {
      type: String,
      required: true
    },
    timeEstimate: {
      type: String,
      default: '30 mins'
    },
    done: {
      type: Boolean,
      default: false
    }
  }],
  timeSlot: {
    start: {
      type: Date,
      default: null
    },
    end: {
      type: Date,
      default: null
    }
  },
  agentLog: [{
    action: { type: String },
    reason: { type: String },
    from: mongoose.Schema.Types.Mixed,
    to: mongoose.Schema.Types.Mixed,
    previousSlot: mongoose.Schema.Types.Mixed,
    newSlot: mongoose.Schema.Types.Mixed,
    shiftMinutes: Number,
    timestamp: { type: Date, default: Date.now }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

TaskSchema.index({ createdBy: 1, status: 1 });
TaskSchema.index({ createdBy: 1, deadline: 1 });

const Task = mongoose.model('Task', TaskSchema);
export default Task;
