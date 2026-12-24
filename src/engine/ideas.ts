import type { Lang } from '../types'
import { topicLines } from './context.ts'

// Topics offered as one-tap examples, with a 24×24 line icon that suits both sides.
// Price and taste are left out because they need a product name. Sleep and alarm
// are too close to the bedtime pair.
const icons = {
  meet: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5',
  rest: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14ZM18 3v5m-2.5-2.5h5',
  tea: 'M6 8h12l-1.4 12a1.5 1.5 0 0 1-1.5 1.3H8.9A1.5 1.5 0 0 1 7.4 20L6 8ZM4.5 8h15M12 8l1.2-5.5H17M10 17.5h.01M13.8 17.5h.01M12 14h.01',
  coriander: 'M12 21.5V10M12 10C9 10 7.3 8 7.3 5 10.4 5 12 7 12 10Zm0 0c0-3 1.6-5 4.7-5 0 3-1.7 5-4.7 5ZM12 17c-3.3 0-5.6-1.6-6.2-4.6C9.2 12.2 12 13.7 12 17Zm0 0c0-3.3 2.8-4.8 6.2-4.6C17.6 15.4 15.3 17 12 17Z',
  cat: 'M12 12c2.6 0 5 2.8 5 5.3 0 1.7-1.2 2.7-2.6 2.7-.9 0-1.5-.4-2.4-.4s-1.5.4-2.4.4C8.2 20 7 19 7 17.3 7 14.8 9.4 12 12 12ZM9 3.6a1.4 1.9 0 1 0 0 3.8 1.4 1.9 0 0 0 0-3.8ZM15 3.6a1.4 1.9 0 1 0 0 3.8 1.4 1.9 0 0 0 0-3.8ZM4.6 8.8a1.4 1.9 0 1 0 0 3.8 1.4 1.9 0 0 0 0-3.8ZM19.4 8.8a1.4 1.9 0 1 0 0 3.8 1.4 1.9 0 0 0 0-3.8Z',
  monday: 'M5 7.5h14a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2ZM8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5M3 12.5c5.5 2.3 12.5 2.3 18 0M12 13v2.5',
  work: 'M6 5h12a1.5 1.5 0 0 1 1.5 1.5V16h-15V6.5A1.5 1.5 0 0 1 6 5ZM2.5 19.5h19',
  weather: 'M14 14.5V5a2 2 0 0 0-4 0v9.5a4 4 0 1 0 4 0ZM12 9v8.5M17.5 5H20m-2.5 4H20',
  pineapple: 'M3 7.5C8.5 4 15.5 4 21 7.5L12 21.5 3 7.5ZM5.2 10.9c4.2-2.4 9.4-2.4 13.6 0M10.2 13.5h.01M14 13.5h.01M12 17h.01',
  exercise: 'M7 6v12M17 6v12M3.5 9v6M20.5 9v6M7 12h10',
  early: 'M3 19h18M6.5 19a5.5 5.5 0 0 1 11 0M12 10V3.5M9.3 6 12 3.5 14.7 6M4 11.5l1.6 1.3M20 11.5l-1.6 1.3',
  travel: 'M12 21.5s7-6.2 7-11.7a7 7 0 0 0-14 0c0 5.5 7 11.7 7 11.7ZM12 7.3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  ai: 'M11 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6ZM19 3v4m-2-2h4',
}

export const IDEAS = Object.entries(icons).map(([topic, icon]) => ({ topic, icon, sides: topicLines(topic) }))

export interface Idea { topic: string; icon: string; line: Record<Lang, string> }

// Three examples on different topics, none of them on screen a moment ago.
export function drawIdeas(previous: Idea[] = []): Idea[] {
  const pool = IDEAS.filter(idea => !previous.some(old => old.topic === idea.topic))
  return Array.from({ length: 3 }, () => {
    const [{ topic, icon, sides }] = pool.splice(Math.floor(Math.random() * pool.length), 1)
    return { topic, icon, line: sides[Math.floor(Math.random() * 2)] }
  })
}
