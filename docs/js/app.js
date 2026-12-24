// The Studio's entry point. Everything runs in this browser: no requests,
// no analytics, no cookies.
import { $$, copyText } from './dom.js'
import { initGallery } from './gallery.js'
import { initMaker } from './maker.js'

function start() {
  const maker = initMaker()
  initGallery({ onCustomize: theme => maker.customize(theme) })

  for (const button of $$('[data-copy]')) {
    button.addEventListener('click', () => {
      const source = document.getElementById(button.dataset.copy)
      if (source) copyText(source.textContent.trim())
    })
  }

  if (location.hash.length > 3) maker.openFromHash(location.hash)
  window.addEventListener('hashchange', () => maker.openFromHash(location.hash))
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start)
else start()
