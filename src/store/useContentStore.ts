import { useMemo } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { quizzes as baseQuizzes, topics as baseTopics } from '@/data/content'
import type { Quiz, Topic } from '@/types'

interface ContentState {
  topicOverrides: Record<string, Topic>
  deletedTopicIds: string[]
  quizOverrides: Record<string, Quiz>
  deletedQuizIds: string[]
  saveTopic: (topic: Topic) => void
  deleteTopic: (id: string) => void
  saveQuiz: (quiz: Quiz) => void
  deleteQuiz: (id: string) => void
  reset: () => void
}

export const useContentStore = create<ContentState>()(
  persist(
    (set) => ({
      topicOverrides: {},
      deletedTopicIds: [],
      quizOverrides: {},
      deletedQuizIds: [],
      saveTopic: (topic) => set((state) => ({
        topicOverrides: { ...state.topicOverrides, [topic.id]: topic },
        deletedTopicIds: state.deletedTopicIds.filter((id) => id !== topic.id),
      })),
      deleteTopic: (id) => set((state) => {
        const overrides = { ...state.topicOverrides }
        delete overrides[id]
        return {
          topicOverrides: overrides,
          deletedTopicIds: [...new Set([...state.deletedTopicIds, id])],
        }
      }),
      saveQuiz: (quiz) => set((state) => ({
        quizOverrides: { ...state.quizOverrides, [quiz.id]: quiz },
        deletedQuizIds: state.deletedQuizIds.filter((id) => id !== quiz.id),
      })),
      deleteQuiz: (id) => set((state) => {
        const overrides = { ...state.quizOverrides }
        delete overrides[id]
        return {
          quizOverrides: overrides,
          deletedQuizIds: [...new Set([...state.deletedQuizIds, id])],
        }
      }),
      reset: () => set({
        topicOverrides: {},
        deletedTopicIds: [],
        quizOverrides: {},
        deletedQuizIds: [],
      }),
    }),
    {
      name: 'evenlyns-content',
      version: 1,
    },
  ),
)

export function useTopics(): Topic[] {
  const overrides = useContentStore((s) => s.topicOverrides)
  const deleted = useContentStore((s) => s.deletedTopicIds)
  return useMemo(() => {
    const base = baseTopics.filter((topic) => !deleted.includes(topic.id) && !overrides[topic.id])
    const custom = Object.values(overrides).filter((topic) => !deleted.includes(topic.id))
    return [...base, ...custom]
  }, [overrides, deleted])
}

export function useTopic(slug: string): Topic | undefined {
  const topics = useTopics()
  return topics.find((topic) => topic.slug === slug)
}

export function useQuizzes(): Quiz[] {
  const overrides = useContentStore((s) => s.quizOverrides)
  const deleted = useContentStore((s) => s.deletedQuizIds)
  return useMemo(() => {
    const base = baseQuizzes.filter((quiz) => !deleted.includes(quiz.id) && !overrides[quiz.id])
    const custom = Object.values(overrides).filter((quiz) => !deleted.includes(quiz.id))
    return [...base, ...custom]
  }, [overrides, deleted])
}

export function useQuiz(id: string): Quiz | undefined {
  const quizzes = useQuizzes()
  return quizzes.find((quiz) => quiz.id === id)
}
