import React, { useState, useRef, useEffect } from 'react';
import {
  ChefHat,
  Camera,
  Upload,
  Clock,
  Sparkles,
  BookOpen,
  ShoppingCart,
  CheckCircle2,
  Trash2,
  Play,
  Pause,
  RotateCcw,
  Heart,
  Plus,
  X,
  Flame,
  Lightbulb,
  Check,
  RefreshCw,
  HelpCircle
} from 'lucide-react';

interface RecipeData {
  recipeName: string;
  visibleIngredients: string[];
  extraBasicsNeeded: string[];
  steps: string[];
  funTip: string;
}

interface SavedRecipe extends RecipeData {
  id: string;
  date: string;
  image?: string;
}

const SAMPLE_PRESETS = [
  {
    name: "Ramen & Egg Glow Up",
    desc: "Instant ramen, egg, green onion, sesame oil",
    image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80",
    ingredients: ["Instant Ramen", "1 Egg", "Green Onion", "Soy Sauce"]
  },
  {
    name: "Grilled Cheese Deluxe",
    desc: "Bread, cheese, butter, tomato slices",
    image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80",
    ingredients: ["Bread slices", "Cheddar Cheese", "Butter", "Tomato"]
  },
  {
    name: "Pantry Tuna Pasta",
    desc: "Pasta, canned tuna, garlic, olive oil, lemon",
    image: "https://images.unsplash.com/photo-1633383718085-02ac9dd62167?auto=format&fit=crop&w=600&q=80",
    ingredients: ["Pasta", "Canned Tuna", "Garlic cloves", "Olive oil", "Lemon"]
  },
  {
    name: "Quick Bean & Rice Bowl",
    desc: "Canned black beans, cooked rice, salsa, cheese",
    image: "https://images.unsplash.com/photo-1543339308-43e59d6b73a6?auto=format&fit=crop&w=600&q=80",
    ingredients: ["Cooked Rice", "Black Beans", "Salsa", "Cheddar Cheese"]
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'cook' | 'cookbook' | 'shopping' | 'guide'>('cook');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [customNotes, setCustomNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recipe, setRecipe] = useState<RecipeData | null>(null);

  // Completed steps tracker
  const [completedSteps, setCompletedSteps] = useState<{ [key: number]: boolean }>({});

  // Saved recipes
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>([]);

  // Shopping list
  const [shoppingList, setShoppingList] = useState<string[]>([
    "Olive Oil / Cooking Spray",
    "Salt & Black Pepper",
    "Garlic Powder",
    "Soy Sauce",
    "Eggs"
  ]);
  const [newItem, setNewItem] = useState('');

  // Camera modal state
  const [showCamera, setShowCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  // Timer state
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [timerActive, setTimerActive] = useState(false);

  useEffect(() => {
    // Load saved recipes and shopping list from localStorage
    const storedRecipes = localStorage.getItem('dorm_chef_saved');
    if (storedRecipes) {
      try { setSavedRecipes(JSON.parse(storedRecipes)); } catch (e) { console.error(e); }
    }
    const storedShopping = localStorage.getItem('dorm_chef_shopping');
    if (storedShopping) {
      try { setShoppingList(JSON.parse(storedShopping)); } catch (e) { console.error(e); }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('dorm_chef_saved', JSON.stringify(savedRecipes));
  }, [savedRecipes]);

  useEffect(() => {
    localStorage.setItem('dorm_chef_shopping', JSON.stringify(shoppingList));
  }, [shoppingList]);

  // Timer effect
  useEffect(() => {
    let interval: any = null;
    if (timerActive && timerSeconds !== null && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds(prev => (prev !== null && prev > 0 ? prev - 1 : 0));
      }, 1000);
    } else if (timerSeconds === 0) {
      setTimerActive(false);
    }
    return () => clearInterval(interval);
  }, [timerActive, timerSeconds]);

  // Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setImagePreview(result);
        setImageBase64(result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Start Camera
  const startCamera = async () => {
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access error:", err);
      alert("Unable to access camera. Please upload an image instead.");
      setShowCamera(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setImagePreview(dataUrl);
        setImageBase64(dataUrl);
        stopCamera();
      }
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setShowCamera(false);
  };

  // Select Preset
  const handleSelectPreset = async (preset: typeof SAMPLE_PRESETS[0]) => {
    setImagePreview(preset.image);
    // Fetch preset image as base64 or pass preset ingredients
    setLoading(true);
    setError(null);
    try {
      // Convert preset image url to base64 via fetch or generate directly with notes
      const response = await fetch(preset.image);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onloadend = async () => {
        const b64 = reader.result as string;
        setImageBase64(b64);
        await generateRecipe(b64, preset.ingredients);
      };
      reader.readAsDataURL(blob);
    } catch (err: any) {
      // Fallback if image fetch fails due to CORS
      await generateRecipe(null, preset.ingredients);
    }
  };

  // Generate recipe via backend API
  const generateRecipe = async (b64Image?: string | null, extraIngs?: string[]) => {
    setLoading(true);
    setError(null);
    setRecipe(null);
    setCompletedSteps({});

    try {
      const payload: any = {
        imageBase64: b64Image !== undefined ? b64Image : imageBase64,
        customIngredients: extraIngs || (customNotes ? customNotes.split(',').map(s => s.trim()) : [])
      };

      const res = await fetch('/api/recipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to cook up a recipe.');
      }

      setRecipe(data);
    } catch (err: any) {
      setError(err.message || 'Something went wrong in the dorm kitchen!');
    } finally {
      setLoading(false);
    }
  };

  const toggleStep = (index: number) => {
    setCompletedSteps(prev => ({ ...prev, [index]: !prev[index] }));
  };

  const saveCurrentRecipe = () => {
    if (!recipe) return;
    const newSaved: SavedRecipe = {
      ...recipe,
      id: Date.now().toString(),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      image: imagePreview || undefined
    };
    setSavedRecipes([newSaved, ...savedRecipes]);
    alert("Recipe saved to your Cookbook! 📖✨");
  };

  const addShoppingItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    setShoppingList([...shoppingList, newItem.trim()]);
    setNewItem('');
  };

  const removeShoppingItem = (index: number) => {
    setShoppingList(shoppingList.filter((_, i) => i !== index));
  };

  const addBasicsToShopping = () => {
    if (!recipe) return;
    const newItems = recipe.extraBasicsNeeded.filter(item => !shoppingList.includes(item));
    if (newItems.length > 0) {
      setShoppingList([...shoppingList, ...newItems]);
      alert("Added missing basics to your shopping list! 🛒");
    } else {
      alert("You already have all these basics on your shopping list!");
    }
  };

  return (
    <div className="min-h-screen bg-amber-50/50 text-slate-800 font-sans pb-16">
      {/* Header */}
      <header className="bg-gradient-to-r from-orange-600 via-amber-600 to-yellow-600 text-white shadow-lg sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2.5 rounded-2xl backdrop-blur-md shadow-inner flex items-center justify-center">
              <ChefHat className="w-8 h-8 text-white animate-bounce" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
                Dorm Chef <span className="text-xs bg-yellow-400 text-amber-950 px-2 py-0.5 rounded-full uppercase font-extrabold shadow-sm">Student Edition</span>
              </h1>
              <p className="text-xs text-orange-100 font-medium">Your friendly home chef for cheap, 30-minute college meals</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1.5 bg-black/15 p-1 rounded-2xl backdrop-blur-md border border-white/10">
            <button
              onClick={() => setActiveTab('cook')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'cook' ? 'bg-white text-orange-700 shadow-md scale-105' : 'text-white/90 hover:bg-white/10'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Chef AI</span>
            </button>
            <button
              onClick={() => setActiveTab('cookbook')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'cookbook' ? 'bg-white text-orange-700 shadow-md scale-105' : 'text-white/90 hover:bg-white/10'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Cookbook ({savedRecipes.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('shopping')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'shopping' ? 'bg-white text-orange-700 shadow-md scale-105' : 'text-white/90 hover:bg-white/10'
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Pantry List</span>
            </button>
            <button
              onClick={() => setActiveTab('guide')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'guide' ? 'bg-white text-orange-700 shadow-md scale-105' : 'text-white/90 hover:bg-white/10'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Tips</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-4xl mx-auto px-4 pt-6">

        {/* TAB 1: CHEF AI GENERATOR */}
        {activeTab === 'cook' && (
          <div className="space-y-6">
            {/* Welcome banner */}
            <div className="bg-gradient-to-br from-orange-500 to-amber-600 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
              <div className="absolute right-0 bottom-0 opacity-10 translate-x-4 translate-y-4 pointer-events-none">
                <ChefHat className="w-64 h-64" />
              </div>
              <div className="relative z-10 max-w-xl">
                <span className="bg-amber-400 text-amber-950 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  Fridge Rescue Mission
                </span>
                <h2 className="text-2xl sm:text-3xl font-black mt-2 leading-tight">
                  What's in your fridge right now? 🥑🍞
                </h2>
                <p className="text-orange-100 text-sm mt-2 leading-relaxed">
                  Snap a quick photo of your ingredients or choose a sample below. I'll whip up an easy, cheap recipe in under 30 minutes!
                </p>
              </div>
            </div>

            {/* Input Section */}
            <div className="bg-white rounded-3xl p-6 shadow-md border border-amber-100 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left: Photo Upload / Capture */}
              <div className="space-y-4">
                <label className="block text-sm font-bold text-slate-700">
                  1. Snap or Upload Photo of Ingredients
                </label>

                {imagePreview ? (
                  <div className="relative rounded-2xl overflow-hidden border-2 border-orange-200 aspect-video bg-slate-100 flex items-center justify-center shadow-inner">
                    <img src={imagePreview} alt="Ingredients" className="w-full h-full object-cover" />
                    <button
                      onClick={() => { setImagePreview(null); setImageBase64(null); setRecipe(null); }}
                      className="absolute top-3 right-3 bg-black/60 text-white p-2 rounded-full hover:bg-black/80 transition"
                      title="Remove image"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-orange-300 rounded-2xl p-6 text-center hover:border-orange-500 transition bg-amber-50/40 flex flex-col items-center justify-center aspect-video">
                    <div className="bg-orange-100 p-3 rounded-full text-orange-600 mb-3">
                      <Camera className="w-8 h-8" />
                    </div>
                    <p className="text-sm font-bold text-slate-700">Take a photo or upload ingredients</p>
                    <p className="text-xs text-slate-400 mt-1">Show me your fridge, pantry shelf, or counter</p>
                    
                    <div className="flex items-center gap-3 mt-4">
                      <button
                        onClick={startCamera}
                        className="bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition flex items-center gap-2"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Use Camera</span>
                      </button>
                      <label className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer transition flex items-center gap-2">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload File</span>
                        <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Quick Presets & Extra Notes */}
              <div className="space-y-4 flex flex-col justify-between">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Or Pick a Student Starter Preset:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {SAMPLE_PRESETS.map((preset, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSelectPreset(preset)}
                        className="text-left p-2.5 rounded-xl border border-orange-100 hover:border-orange-400 hover:bg-orange-50/50 transition group flex flex-col justify-between"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-800 group-hover:text-orange-700">{preset.name}</p>
                          <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{preset.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <label className="block text-xs font-bold text-slate-600">
                    Any extra ingredients or dietary notes? (Optional)
                  </label>
                  <input
                    type="text"
                    value={customNotes}
                    onChange={(e) => setCustomNotes(e.target.value)}
                    placeholder="e.g. have garlic, soy sauce, gluten-free"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <button
                  onClick={() => generateRecipe()}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-black py-3 px-6 rounded-2xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50 text-sm tracking-wide"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>Chef AI is cooking up your recipe...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      <span>Get My 30-Min College Recipe!</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-sm font-medium flex items-center gap-3">
                <span className="bg-red-200 p-2 rounded-xl">⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* RECIPE RESULT CARD (Matching exact user format requirements) */}
            {recipe && (
              <div className="bg-white rounded-3xl shadow-xl border-2 border-orange-200 overflow-hidden animate-fade-in">
                {/* Recipe Header banner */}
                <div className="bg-gradient-to-r from-orange-600 to-amber-600 p-6 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="bg-white/20 px-2.5 py-0.5 rounded-full text-xs font-bold backdrop-blur-md flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Under 30 Mins
                      </span>
                      <span className="bg-yellow-400 text-amber-950 px-2.5 py-0.5 rounded-full text-xs font-black">
                        ⚡ Budget Friendly
                      </span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black">{recipe.recipeName}</h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={saveCurrentRecipe}
                      className="bg-white/20 hover:bg-white/30 text-white p-2.5 rounded-xl backdrop-blur-md transition flex items-center gap-1.5 text-xs font-bold"
                      title="Save Recipe"
                    >
                      <Heart className="w-4 h-4 text-red-300 fill-red-300" />
                      <span>Save</span>
                    </button>
                    <button
                      onClick={addBasicsToShopping}
                      className="bg-white text-orange-700 hover:bg-orange-50 px-3 py-2.5 rounded-xl font-bold text-xs shadow-md transition flex items-center gap-1.5"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>Add Basics to List</span>
                    </button>
                  </div>
                </div>

                <div className="p-6 sm:p-8 space-y-6">
                  {/* Timer widget if active */}
                  {timerSeconds !== null && (
                    <div className="bg-amber-100 border border-amber-300 p-4 rounded-2xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Clock className="w-6 h-6 text-orange-600 animate-pulse" />
                        <div>
                          <p className="text-xs font-bold text-amber-900 uppercase">Cooking Timer</p>
                          <p className="text-2xl font-black text-amber-950">
                            {Math.floor(timerSeconds / 60)}:{String(timerSeconds % 60).padStart(2, '0')}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setTimerActive(!timerActive)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold text-white shadow-sm transition ${
                            timerActive ? 'bg-amber-600 hover:bg-amber-700' : 'bg-green-600 hover:bg-green-700'
                          }`}
                        >
                          {timerActive ? 'Pause' : 'Start'}
                        </button>
                        <button
                          onClick={() => { setTimerSeconds(null); setTimerActive(false); }}
                          className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-2 rounded-xl text-xs font-bold transition"
                        >
                          Reset
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Quick timer presets */}
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="font-bold text-slate-500">Quick Timers:</span>
                    <button onClick={() => { setTimerSeconds(180); setTimerActive(true); }} className="bg-amber-100 hover:bg-amber-200 text-amber-900 px-2.5 py-1 rounded-lg font-bold transition">
                      3m (Boil/Sauté)
                    </button>
                    <button onClick={() => { setTimerSeconds(300); setTimerActive(true); }} className="bg-amber-100 hover:bg-amber-200 text-amber-900 px-2.5 py-1 rounded-lg font-bold transition">
                      5m (Simmer)
                    </button>
                    <button onClick={() => { setTimerSeconds(600); setTimerActive(true); }} className="bg-amber-100 hover:bg-amber-200 text-amber-900 px-2.5 py-1 rounded-lg font-bold transition">
                      10m (Cook Pasta)
                    </button>
                    <button onClick={() => { setTimerSeconds(900); setTimerActive(true); }} className="bg-amber-100 hover:bg-amber-200 text-amber-900 px-2.5 py-1 rounded-lg font-bold transition">
                      15m (Bake/Simmer)
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* 2. Ingredients I can see in the photo */}
                    <div className="bg-amber-50/70 p-5 rounded-2xl border border-amber-200/60">
                      <h4 className="text-sm font-black text-amber-900 uppercase tracking-wide flex items-center gap-2 mb-3">
                        <span className="bg-orange-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
                        Ingredients in your photo
                      </h4>
                      <ul className="space-y-2">
                        {recipe.visibleIngredients.map((item, idx) => (
                          <li key={idx} className="flex items-center gap-2 text-sm text-slate-700 font-medium bg-white p-2.5 rounded-xl shadow-xs border border-amber-100">
                            <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* 3. Extra basics I might need */}
                    <div className="bg-orange-50/70 p-5 rounded-2xl border border-orange-200/60">
                      <h4 className="text-sm font-black text-orange-900 uppercase tracking-wide flex items-center gap-2 mb-3">
                        <span className="bg-orange-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">3</span>
                        Extra basics needed
                      </h4>
                      <ul className="space-y-2">
                        {recipe.extraBasicsNeeded.map((item, idx) => (
                          <li key={idx} className="flex items-center justify-between text-sm text-slate-700 font-medium bg-white p-2.5 rounded-xl shadow-xs border border-orange-100">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-orange-400"></span>
                              <span>{item}</span>
                            </div>
                            <span className="text-[10px] bg-orange-100 text-orange-800 px-2 py-0.5 rounded-md font-bold">Pantry</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* 4. Steps (Numbered, max 6) */}
                  <div className="space-y-4 pt-2">
                    <h4 className="text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-2">
                      <span className="bg-orange-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">4</span>
                      Steps (Max 6)
                    </h4>
                    <div className="space-y-3">
                      {recipe.steps.slice(0, 6).map((step, idx) => {
                        const isChecked = completedSteps[idx];
                        return (
                          <div
                            key={idx}
                            onClick={() => toggleStep(idx)}
                            className={`p-4 rounded-2xl border transition cursor-pointer flex items-start gap-3.5 ${
                              isChecked
                                ? 'bg-green-50/60 border-green-200 text-slate-400 line-through'
                                : 'bg-white border-amber-100 hover:border-orange-300 text-slate-800 shadow-xs'
                            }`}
                          >
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 transition ${
                              isChecked ? 'bg-green-600 text-white' : 'bg-orange-100 text-orange-700'
                            }`}>
                              {isChecked ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                            </div>
                            <p className="text-sm font-medium leading-relaxed flex-1">{step}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 5. One fun tip */}
                  <div className="bg-gradient-to-r from-amber-500 to-yellow-500 p-5 rounded-2xl text-amber-950 shadow-md flex items-start gap-4">
                    <div className="bg-white/30 p-2.5 rounded-xl shrink-0 backdrop-blur-sm">
                      <Lightbulb className="w-6 h-6 text-amber-950 animate-bounce" />
                    </div>
                    <div>
                      <h5 className="text-xs font-black uppercase tracking-wider opacity-80">5. One Fun Chef Tip</h5>
                      <p className="text-sm font-bold mt-1 leading-snug">{recipe.funTip}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SAVED COOKBOOK */}
        {activeTab === 'cookbook' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-slate-800">Your Dorm Cookbook 📖</h2>
                <p className="text-sm text-slate-500">Saved recipes you can cook anytime in your dorm room.</p>
              </div>
              <span className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-xs font-bold">
                {savedRecipes.length} saved
              </span>
            </div>

            {savedRecipes.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-amber-100 shadow-sm space-y-3">
                <div className="bg-amber-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto text-amber-500">
                  <BookOpen className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-700">No saved recipes yet!</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Generate a recipe using the Chef AI tab and click the "Save" button to store it in your cookbook.
                </p>
                <button
                  onClick={() => setActiveTab('cook')}
                  className="bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-md transition inline-flex items-center gap-2 mt-2"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Generate Recipe</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedRecipes.map((item) => (
                  <div key={item.id} className="bg-white rounded-3xl p-5 border border-amber-100 shadow-md space-y-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full font-bold">
                          {item.date}
                        </span>
                        <button
                          onClick={() => setSavedRecipes(savedRecipes.filter(r => r.id !== item.id))}
                          className="text-slate-400 hover:text-red-500 transition p-1"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <h3 className="text-lg font-black text-slate-800">{item.recipeName}</h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        <strong className="text-slate-700">Ingredients:</strong> {item.visibleIngredients.join(', ')}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <button
                        onClick={() => { setRecipe(item); setActiveTab('cook'); }}
                        className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1"
                      >
                        <span>View Recipe & Steps →</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SHOPPING LIST */}
        {activeTab === 'shopping' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-black text-slate-800">Dorm Pantry Checklist 🛒</h2>
              <p className="text-sm text-slate-500">Keep these cheap college basics stocked for instant meals.</p>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-md border border-amber-100 space-y-6">
              <form onSubmit={addShoppingItem} className="flex gap-2">
                <input
                  type="text"
                  value={newItem}
                  onChange={(e) => setNewItem(e.target.value)}
                  placeholder="Add item (e.g. Rice, Sriracha, Eggs)..."
                  className="flex-1 text-xs px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <button
                  type="submit"
                  className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-5 py-3 rounded-xl shadow-md transition flex items-center gap-1.5 text-xs shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Item</span>
                </button>
              </form>

              <div className="space-y-2">
                {shoppingList.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-amber-50/50 border border-amber-100/80">
                    <div className="flex items-center gap-3">
                      <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                      <span className="text-sm font-medium text-slate-800">{item}</span>
                    </div>
                    <button
                      onClick={() => removeShoppingItem(idx)}
                      className="text-slate-400 hover:text-red-500 transition p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: CHEF'S SURVIVAL GUIDE */}
        {activeTab === 'guide' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-black text-slate-800">Dorm Chef's Survival Guide 💡</h2>
              <p className="text-sm text-slate-500">Pro tips for cooking in a dorm with a microwave, mini-fridge, and hotplate.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white p-6 rounded-3xl border border-amber-100 shadow-md space-y-2">
                <div className="bg-orange-100 text-orange-700 w-10 h-10 rounded-2xl flex items-center justify-center font-bold mb-3">
                  🔥
                </div>
                <h3 className="text-base font-black text-slate-800">Microwave Magic</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Always cover bowls with a paper towel when microwaving tomato sauce or eggs to avoid explosive cleanups. Steam veggies in a bowl with 2 tablespoons of water and a plate cover!
                </p>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-amber-100 shadow-md space-y-2">
                <div className="bg-orange-100 text-orange-700 w-10 h-10 rounded-2xl flex items-center justify-center font-bold mb-3">
                  🧊
                </div>
                <h3 className="text-base font-black text-slate-800">Mini-Fridge Storage</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Keep eggs in the main body of your mini-fridge (not the door where temperature fluctuates). Store leftover rice completely flat in ziplock bags to freeze or chill fast.
                </p>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-amber-100 shadow-md space-y-2">
                <div className="bg-orange-100 text-orange-700 w-10 h-10 rounded-2xl flex items-center justify-center font-bold mb-3">
                  🧂
                </div>
                <h3 className="text-base font-black text-slate-800">The Holy Trinity of Flavor</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Keep soy sauce, hot sauce (Sriracha or Cholula), and garlic powder in your backpack. They instantly rescue any bland campus dining hall or quick ramen meal.
                </p>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-amber-100 shadow-md space-y-2">
                <div className="bg-orange-100 text-orange-700 w-10 h-10 rounded-2xl flex items-center justify-center font-bold mb-3">
                  ⏱️
                </div>
                <h3 className="text-base font-black text-slate-800">Under 30 Minutes Rule</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  College schedules are packed! Pre-chop your veggies or use frozen mixed vegetables to cut prep time down to 2 minutes flat.
                </p>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* CAMERA MODAL */}
      {showCamera && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-800">Snap Your Ingredients 📸</h3>
              <button onClick={stopCamera} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-4/3 flex items-center justify-center">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={capturePhoto}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 rounded-xl shadow-md transition flex items-center justify-center gap-2 text-sm"
              >
                <Camera className="w-4 h-4" />
                <span>Capture Photo</span>
              </button>
              <button
                onClick={stopCamera}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-5 py-3 rounded-xl transition text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-16 text-center text-xs text-slate-400 py-6 border-t border-amber-100">
        <p>Dorm Chef 🍳 - Built with Gemini AI for College Students Everywhere.</p>
      </footer>
    </div>
  );
}
