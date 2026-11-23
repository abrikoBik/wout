import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { PlanProvider } from './context/PlanContext'
import Header from './components/ui/Header'
import MusclePicker from './pages/MusclePicker'
import PlanCreator from './pages/PlanCreator'
import ExerciseList from './pages/ExerciseList'
import ExerciseDetail from './pages/ExerciseDetail'
import Calories from './pages/Calories'
import Profile from './pages/Profile'
import './App.css'

function App() {
  function handleMuscleSelect(muscle) {
    console.log('Selected muscle group:', muscle.id)
  }

  return (
    <PlanProvider>
      <BrowserRouter>
        <Header />
        <Routes>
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

          {/* Профиль / Профили атлетов */}
          <Route path="/profile" element={<Profile />} />
          <Route path="/profiles" element={<Profile />} />

          {/* Главная страница перенаправляет на создание плана */}
          <Route path="/" element={<PlanCreator />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/create-plan" replace />} />
        </Routes>
      </BrowserRouter>
    </PlanProvider>
  )
}

export default App
