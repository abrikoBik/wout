import { useEffect, useState } from 'react'
import { retryChanges, uploadChanges } from '../../api/offline'
import { useAuth } from '../../context/AuthContext'

export default function SyncStatus() {
  const { profile } = useAuth()
  const [message, setMessage] = useState('')
  const id = profile?.id

  useEffect(() => {
    if (!id) return
    const status = event => {
      if (event.detail.id === id) setMessage(event.detail.message)
    }
    const resume = () => {
      if (!document.hidden) uploadChanges()
    }
    window.addEventListener('wout-sync', status)
    window.addEventListener('online', resume)
    window.addEventListener('focus', resume)
    window.addEventListener('pageshow', resume)
    document.addEventListener('visibilitychange', resume)
    const timer = setInterval(resume, 15000)
    resume()
    return () => {
      clearInterval(timer)
      window.removeEventListener('wout-sync', status)
      window.removeEventListener('online', resume)
      window.removeEventListener('focus', resume)
      window.removeEventListener('pageshow', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [id])

  return message && (
    <div role="status" className="sync-status">
      {message}
      <button type="button" onClick={retryChanges}>Повторить</button>
    </div>
  )
}
