import { createContext } from 'react'

// Called with the new full path after a language switch so the app can move to that language's basename.
export const LangNavContext = createContext(() => {})
