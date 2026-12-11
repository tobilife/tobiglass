import { createElement } from 'react'
import { hydrateRoot } from 'react-dom/client'

import { App } from './react-app.mjs'

// 수화 중 복구 가능한 오류(서버와 다른 마크업)를 모아 둔다: 시험이 비어 있는지 본다
window.hydrationErrors = []
hydrateRoot(document.getElementById('root'), createElement(App), { onRecoverableError: (error) => window.hydrationErrors.push(String(error)) })
