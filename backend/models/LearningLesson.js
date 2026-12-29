const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema(
  {
    heading: { type: String, required: true },
    paragraphs: { type: [String], default: [] },
    bullets: { type: [String], default: [] },
    callout: { type: String, default: '' },
  },
  { _id: false }
);

/** A single lesson in the Learning Center (SDG 4 - Quality Education). */
const learningLessonSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    summary: { type: String, default: '' },
    category: { type: String, default: 'Basics', trim: true },
    order: { type: Number, default: 0, index: true },
    readingMinutes: { type: Number, default: 5, min: 1 },
    keyTakeaways: { type: [String], default: [] },
    content: { type: [sectionSchema], default: [] },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LearningLesson', learningLessonSchema);
