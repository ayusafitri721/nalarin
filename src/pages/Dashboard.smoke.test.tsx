// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, beforeAll } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Dashboard from './Dashboard'
import { quizzes, topics } from '@/data/content'
import { defaultTheme, useAppStore } from '@/store/useAppStore'
import { useFocusStore } from '@/store/useFocusStore'

function stubBrowserApis() {
  beforeAll(() => {
    ;(globalThis as any).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    if (!window.matchMedia) {
      ;(window as any).matchMedia = (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener() {},
        removeListener() {},
        addEventListener() {},
        removeEventListener() {},
        dispatchEvent() {},
      })
    }
  })
}

function renderDashboard() {
  return render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  )
}

describe('Dashboard smoke', () => {
  beforeEach(() => {
    stubBrowserApis()
    localStorage.clear()
    useAppStore.setState({
      user: {
        name: 'Test User',
        username: 'test',
        email: 'test@example.com',
        level: 1,
        xp: 0,
        streak: 0,
        longestStreak: 0,
        totalActiveDays: 0,
        companion: 'nori',
        avatar: '',
      },
      completedLessons: [],
      quizResults: [],
      onboarding: {
        name: 'Test User',
        upnCampus: 'upnvj',
        goals: ['knowledge'],
        dailyGoal: 10,
        companion: 'nori',
        theme: defaultTheme,
      },
    })
    useFocusStore.setState({ history: [] })
  })

  afterEach(() => {
    localStorage.clear()
  })

  it('renders dashboard with campus set and no crash', () => {
    renderDashboard()
    expect(screen.getAllByText(/Selamat/).length).toBeGreaterThan(0)
    expect(screen.getByText('UPNVJ')).toBeTruthy()
    expect(screen.getByText('UPN Veteran Jakarta')).toBeTruthy()
    expect(screen.queryByText(/UPN "Veteran" Jakarta · sesuai pendaftaranmu/)).toBeNull()
    expect(screen.queryByText(/undefined/)).toBeNull()
  })

  it('renders dashboard with legacy onboarding (no upnCampus) without crash', () => {
    useAppStore.setState({
      onboarding: {
        name: 'Test User',
        goals: ['knowledge'],
        dailyGoal: 10,
        companion: 'nori',
        theme: defaultTheme,
      } as any,
    })
    renderDashboard()
    expect(screen.getAllByText(/Selamat/).length).toBeGreaterThan(0)
  })

  it('every topic has lessons and a quiz with questions', () => {
    expect(topics.length).toBeGreaterThan(0)
    for (const topic of topics) {
      expect(topic.lessons.length).toBeGreaterThan(0)
      const quiz = quizzes.find((item) => item.id === topic.quizId)
      expect(quiz?.questions.length ?? 0).toBeGreaterThan(0)
    }
    for (const campus of ['upnvj', 'upnvy', 'upnvt']) {
      expect(topics.some((topic) => topic.slug.startsWith(`${campus}-`))).toBe(true)
    }
  })
})
