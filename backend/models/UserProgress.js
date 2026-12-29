const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    quizSlug: { type: String, required: true },
    correct: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    score: { type: Number, required: true, min: 0, max: 100 },
    passed: { type: Boolean, default: false },
    answers: { type: [Number], default: [] },
    submittedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const badgeSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    earnedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

/** Learning progress for one user: lessons completed, quiz scores, badges. */
const userProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    completedLessons: { type: [String], default: [] },
    quizSubmissions: { type: [submissionSchema], default: [] },
    badges: { type: [badgeSchema], default: [] },
    streak: { type: Number, default: 0, min: 0 },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('UserProgress', userProgressSchema);
