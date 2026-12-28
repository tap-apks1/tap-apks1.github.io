window.hellGameReady=(async function platform(manifest) {
  try {
    const og = window.OpenGame.og
    await og.init({ manifest })
    const game = document.getElementById('game')
    og.onPause(paused => {
      if (paused && game.dataset.state === 'playing') document.getElementById('pause').click()
    })
    const watcher = new MutationObserver(playable)
    function playable() {
      if (game.dataset.state === 'loading') return
      watcher.disconnect()
      requestAnimationFrame(() => og.ready())
    }
    watcher.observe(game, {attributes:true, attributeFilter:['data-state']})
    playable()
    return og
  } catch {
    return null
  }
})({"leaderboards":[{"key":"points","order":"desc","label":"Hell City","min":0,"max":100000000,"keep":"best","columns":[{"key":"kills","label":"Kills","format":"integer"},{"key":"start","label":"First level","format":"integer"},{"key":"level","label":"Last level","format":"integer"},{"key":"won","label":"Victory","format":"integer"}]}]});
