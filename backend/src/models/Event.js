const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      trim: true,
      maxlength: [60, 'Category cannot exceed 60 characters'],
      default: 'Technology',
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 8,
        message: 'You can attach at most 8 tags to an event',
      },
    },
    level: {
      type: String,
      enum: {
        values: ['All Levels', 'Beginner', 'Intermediate', 'Advanced'],
        message: 'Level must be All Levels, Beginner, Intermediate, or Advanced',
      },
      default: 'All Levels',
    },
    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
      minlength: [2, 'Venue must be at least 2 characters'],
      maxlength: [200, 'Venue cannot exceed 200 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Event date and time is required'],
    },
    endTime: {
      type: String,
      trim: true,
      maxlength: [40, 'End time label cannot exceed 40 characters'],
      default: '',
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required'],
    },
    maxCapacity: {
      type: Number,
      required: [true, 'Maximum capacity is required'],
      min: [1, 'Maximum capacity must be at least 1'],
      max: [100000, 'Maximum capacity cannot exceed 100,000'],
      validate: {
        validator: Number.isInteger,
        message: 'Maximum capacity must be a whole number',
      },
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: [0, 'Registered count cannot be negative'],
    },
    learningHours: {
      type: Number,
      default: 2,
      min: [0, 'Learning hours cannot be negative'],
      max: [200, 'Learning hours cannot exceed 200'],
    },
    featured: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: {
        values: ['published', 'cancelled'],
        message: 'Status must be published or cancelled',
      },
      default: 'published',
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Cancellation reason cannot exceed 500 characters'],
      default: '',
    },
    organizerName: {
      type: String,
      trim: true,
      maxlength: [120, 'Organizer display name cannot exceed 120 characters'],
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorizedOrganizers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

eventSchema.index({ date: 1, status: 1 });
eventSchema.index({ category: 1 });
eventSchema.index({ createdBy: 1 });
eventSchema.index({ authorizedOrganizers: 1 });
eventSchema.index({ title: 'text', description: 'text', category: 'text', venue: 'text' });

eventSchema.pre('validate', function validateDates(next) {
  if (this.date && this.registrationDeadline) {
    if (new Date(this.registrationDeadline) > new Date(this.date)) {
      this.invalidate('registrationDeadline', 'Registration deadline cannot be after the event date');
    }
  }
  next();
});

module.exports = mongoose.model('Event', eventSchema);
