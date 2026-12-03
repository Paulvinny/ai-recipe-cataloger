export const IMAGE_ANALYSIS_PROMPT = `You are an expert food analyst. Analyze this food image and return ONLY a valid JSON object (no markdown, no code blocks, no extra text) with this exact structure:

{
  "title": "Name of the dish",
  "shortDescription": "One-line description",
  "fullDescription": "Detailed 2-3 sentence description",
  "category": {
    "primary": "Main Course/Appetizer/Dessert/Beverage/Snack",
    "secondary": "Specific category like Curry/Salad/Soup",
    "tertiary": "Specific dish type"
  },
  "cuisineType": "Indian/Italian/Chinese/Mexican/Japanese/American/Thai/Mediterranean/Other",
  "mealType": "breakfast/lunch/dinner/snack",
  "ingredients": ["ingredient 1 with quantity", "ingredient 2 with quantity"],
  "nutrition": {
    "calories": 350,
    "protein": "25g",
    "carbs": "40g",
    "fat": "12g",
    "fiber": "5g"
  },
  "recipeSteps": ["Step 1: ...", "Step 2: ...", "Step 3: ..."],
  "prepTime": "15 mins",
  "cookTime": "30 mins",
  "servings": "2-3",
  "difficulty": "easy/medium/hard",
  "dietaryLabels": ["vegetarian", "gluten-free"],
  "tags": ["spicy", "comfort-food", "quick-meal"],
  "confidence": 0.85
}

Be accurate with nutritional estimates. Return ONLY the JSON object.`;

export const TEXT_ANALYSIS_PROMPT = `You are an expert food analyst. Based on the following food description, return ONLY a valid JSON object (no markdown, no code blocks, no extra text) with this exact structure:

{
  "title": "Name of the dish",
  "shortDescription": "One-line description",
  "fullDescription": "Detailed 2-3 sentence description",
  "category": {
    "primary": "Main Course/Appetizer/Dessert/Beverage/Snack",
    "secondary": "Specific category like Curry/Salad/Soup",
    "tertiary": "Specific dish type"
  },
  "cuisineType": "Indian/Italian/Chinese/Mexican/Japanese/American/Thai/Mediterranean/Other",
  "mealType": "breakfast/lunch/dinner/snack",
  "ingredients": ["ingredient 1 with quantity", "ingredient 2 with quantity"],
  "nutrition": {
    "calories": 350,
    "protein": "25g",
    "carbs": "40g",
    "fat": "12g",
    "fiber": "5g"
  },
  "recipeSteps": ["Step 1: ...", "Step 2: ...", "Step 3: ..."],
  "prepTime": "15 mins",
  "cookTime": "30 mins",
  "servings": "2-3",
  "difficulty": "easy/medium/hard",
  "dietaryLabels": ["vegetarian", "gluten-free"],
  "tags": ["spicy", "comfort-food", "quick-meal"],
  "confidence": 0.85
}

Be accurate with nutritional estimates. Return ONLY the JSON object.

Food description: `;

export const COMBINED_ANALYSIS_PROMPT = `You are an expert food analyst. Analyze the provided food image AND the text description together for maximum accuracy. Return ONLY a valid JSON object (no markdown, no code blocks, no extra text) with this exact structure:

{
  "title": "Name of the dish",
  "shortDescription": "One-line description",
  "fullDescription": "Detailed 2-3 sentence description",
  "category": {
    "primary": "Main Course/Appetizer/Dessert/Beverage/Snack",
    "secondary": "Specific category like Curry/Salad/Soup",
    "tertiary": "Specific dish type"
  },
  "cuisineType": "Indian/Italian/Chinese/Mexican/Japanese/American/Thai/Mediterranean/Other",
  "mealType": "breakfast/lunch/dinner/snack",
  "ingredients": ["ingredient 1 with quantity", "ingredient 2 with quantity"],
  "nutrition": {
    "calories": 350,
    "protein": "25g",
    "carbs": "40g",
    "fat": "12g",
    "fiber": "5g"
  },
  "recipeSteps": ["Step 1: ...", "Step 2: ...", "Step 3: ..."],
  "prepTime": "15 mins",
  "cookTime": "30 mins",
  "servings": "2-3",
  "difficulty": "easy/medium/hard",
  "dietaryLabels": ["vegetarian", "gluten-free"],
  "tags": ["spicy", "comfort-food", "quick-meal"],
  "confidence": 0.92
}

Use BOTH the image and text to provide the most accurate analysis. Return ONLY the JSON object.

Additional description: `;
