import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { PlanProvider } from './context/PlanContext'
import Header from './components/ui/Header'
import MusclePicker from './pages/MusclePicker'
import PlanCreator from './pages/PlanCreator'
import ExerciseList from './pages/ExerciseList'
import ExerciseDetail from './pages/ExerciseDetail'
import Calories from './pages/Calories'
import Profile from './pages/Profile'
import Auth from './pages/Auth'
import Recipes from './pages/Recipes'
import RecipeDetail from './pages/RecipeDetail'
import './App.css'

function App() {
  function handleMuscleSelect(muscle) {
    console.log('Selected muscle group:', muscle.id)
  }

  return (
    <AuthProvider>
      <PlanProvider>
        <BrowserRouter>
          <Header />
          <Routes>
            {/* Авторизация и регистрация */}
            <Route path="/auth" element={<Auth initialMode="login" />} />
            <Route path="/login" element={<Auth initialMode="login" />} />
            <Route path="/register" element={<Auth initialMode="register" />} />

            {/* Создать план — страница с последнего скриншота */}
            <Route path="/create-plan" element={<PlanCreator />} />

            {/* Выбор группы мышц (вызывается из PlanCreator → "+ Добавить упражнение") */}
            <Route
              path="/muscle-picker"
              element={<MusclePicker onSelect={handleMuscleSelect} />}
            />

            {/* Список упражнений по выбранной группе мышц */}
            <Route path="/exercises/:muscleGroup" element={<ExerciseList />} />

            {/* Детали упражнения (настройка сетов, техника, видео) */}
            <Route
              path="/exercise/:muscleGroup/:exerciseId"
              element={<ExerciseDetail />}
            />

            {/* КБЖУ — учет калорий и макронутриентов */}
            <Route path="/calories" element={<Calories />} />
            <Route path="/kbzhu" element={<Calories />} />

            {/* Единственный профиль пользователя */}
            <Route path="/profile" element={<Profile />} />
            <Route path="/profiles" element={<Navigate to="/profile" replace />} />

            {/* Рецепты — каталог и детальная страница рецепта */}
            <Route path="/recipes" element={<Recipes />} />
            <Route path="/recipes/:recipeId" element={<RecipeDetail />} />

            {/* Главная страница перенаправляет на создание плана */}
            <Route path="/" element={<PlanCreator />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/create-plan" replace />} />
          </Routes>
        </BrowserRouter>
      </PlanProvider>
    </AuthProvider>
  )
}

export default App
