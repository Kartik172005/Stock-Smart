const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    options: {
      type: [String],
      required: true,
      validate: [(v) => v.length >= 2 && v.length <= 6, 'A question needs 2-6 options.'],
    },
    /** Index into `options` of the correct answer. Never sent to clients. */
    answerIndex: { type: Number, required: true, min: 0 },
    explanation: { type: String, default: '' },
  },
  { _id: true }
);

/** MCQ quiz attached to one or more lessons. */
const quizSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    lessonSlug: { type: String, default: '', index: true },
    questions: { type: [questionSchema], default: [] },
    /** Minimum score (percent) required to earn the badge for this quiz. */
    passScore: { type: Number, default: 60, min: 0, max: 100 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Quiz', quizSchema);
