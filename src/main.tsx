import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/inter/wght-italic.css'
import './styles.css'
import { Presentation } from './Presentation'

createRoot(document.getElementById('root')!).render(<Presentation />)
