import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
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

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', background: '#040900', color: '#dcebcc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        Загрузка...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />
  }

  return children
}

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

            {/* Создать план */}
            <Route
              path="/create-plan"
              element={
                <ProtectedRoute>
                  <PlanCreator />
                </ProtectedRoute>
              }
            />

            {/* Выбор группы мышц */}
            <Route
              path="/muscle-picker"
              element={
                <ProtectedRoute>
                  <MusclePicker onSelect={handleMuscleSelect} />
                </ProtectedRoute>
              }
            />

            {/* Список упражнений по выбранной группе мышц */}
            <Route
              path="/exercises/:muscleGroup"
              element={
                <ProtectedRoute>
                  <ExerciseList />
                </ProtectedRoute>
              }
            />

            {/* Детали упражнения */}
            <Route
              path="/exercise/:muscleGroup/:exerciseId"
              element={
                <ProtectedRoute>
                  <ExerciseDetail />
                </ProtectedRoute>
              }
            />

            {/* КБЖУ — учет калорий и макронутриентов */}
            <Route
              path="/calories"
              element={
                <ProtectedRoute>
                  <Calories />
                </ProtectedRoute>
              }
            />
            <Route
              path="/kbzhu"
              element={
                <ProtectedRoute>
                  <Calories />
                </ProtectedRoute>
              }
            />

            {/* Профиль пользователя */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route path="/profiles" element={<Navigate to="/profile" replace />} />

            {/* Рецепты — каталог и детальная страница рецепта */}
            <Route path="/recipes" element={<Recipes />} />
            <Route path="/recipes/:recipeId" element={<RecipeDetail />} />

            {/* Главная страница */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <PlanCreator />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/create-plan" replace />} />
          </Routes>
        </BrowserRouter>
      </PlanProvider>
    </AuthProvider>
  )
}

export default App
