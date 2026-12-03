import mongoose from 'mongoose';

const recipeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  shortDescription: String,
  fullDescription: String,
  category: {
    primary: String,
    secondary: String,
    tertiary: String
  },
  attributes: Object,
  tags: [String],
  ingredients: [String],
  nutrition: {
    calories: Number,
    protein: String,
    carbs: String,
    fat: String,
    fiber: String
  },
  recipeSteps: [String],
  cuisineType: String,
  mealType: String,
  dietaryLabels: [String],
  prepTime: String,
  cookTime: String,
  servings: String,
  difficulty: { type: String, default: 'medium' },
  confidence: Number,
  dataSource: Object,
  sourceType: { type: String, enum: ['image', 'text', 'combined', 'batch'], default: 'text' },
  originalFilename: String,
  originalDescription: String,
  status: { type: String, enum: ['draft', 'published'], default: 'draft' }
}, { timestamps: true });

// Text index for search
recipeSchema.index({ title: 'text', shortDescription: 'text', tags: 'text' });

export const Recipe = mongoose.model('Recipe', recipeSchema);

export async function initDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/smart_food_catalog';
  await mongoose.connect(uri);
  console.log('MongoDB connection established.');
}
