import { useState, useEffect, useCallback } from 'react'
import { seedFMS } from './fmsSeed'

const STORAGE_KEY = 'fms_database_v2'
const listeners = new Set()

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch (e) {
    console.warn('FMS local cache read failed, re-seeding:', e)
  }
  const initial = seedFMS()
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
  } catch {}
  return initial
}

let memoryState = loadState()

function emit() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState))
  } catch {}
  listeners.forEach(fn => fn(memoryState))
}

export function getFMSState() {
  return memoryState
}

export function updateFMS(updater) {
  memoryState = typeof updater === 'function' ? updater(memoryState) : { ...memoryState, ...updater }
  emit()
  return memoryState
}

export function resetFMSData() {
  memoryState = seedFMS()
  emit()
  return memoryState
}

export function useFMS() {
  const [data, setData] = useState(memoryState)

  useEffect(() => {
    listeners.add(setData)
    return () => listeners.delete(setData)
  }, [])

  const addItem = useCallback((collection, item) => {
    updateFMS(prev => ({
      ...prev,
      [collection]: [item, ...(prev[collection] || [])]
    }))
  }, [])

  const updateItem = useCallback((collection, id, patch) => {
    updateFMS(prev => ({
      ...prev,
      [collection]: (prev[collection] || []).map(item =>
        item.id === id ? { ...item, ...(typeof patch === 'function' ? patch(item) : patch) } : item
      )
    }))
  }, [])

  const removeItem = useCallback((collection, id) => {
    updateFMS(prev => ({
      ...prev,
      [collection]: (prev[collection] || []).filter(item => item.id !== id)
    }))
  }, [])

  const updateSettings = useCallback((patch) => {
    updateFMS(prev => ({
      ...prev,
      settings: { ...prev.settings, ...patch }
    }))
  }, [])

  return { data, addItem, updateItem, removeItem, updateSettings, resetFMS: resetFMSData }
}

export function formatINR(amount, compact = false) {
  const num = Number(amount) || 0
  if (compact) {
    if (Math.abs(num) >= 10000000) return `₹${(num / 10000000).toFixed(2)}Cr`
    if (Math.abs(num) >= 100000) return `₹${(num / 100000).toFixed(1)}L`
    if (Math.abs(num) >= 1000) return `₹${(num / 1000).toFixed(0)}K`
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(num)
}

export function exportCSV(filename, rows) {
  if (!rows || !rows.length) return
  const headers = Object.keys(rows[0])
  const csv = [
    headers.join(','),
    ...rows.map(r => headers.map(h => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(','))
  ].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

