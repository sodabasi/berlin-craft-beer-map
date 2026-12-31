// Lets a visitor turn the visit count off. lib/count.js checks the same key before it sends anything.
(() => {
  const button = document.querySelector('#count'),
    state = document.querySelector('#count-state');
  const isOff = () => localStorage.getItem('skipgc') === 't';
  const show = () => {
    button.textContent = isOff() ? 'Count my visits again' : 'Stop counting my visits';
    state.textContent = isOff() ? 'Your visits from this browser are not counted.' : '';
  };
  try {
    show();
  } catch {
    state.textContent =
      'Your browser blocks storage for this site, so your visits are not counted.';
    return;
  }
  button.hidden = false;
  button.addEventListener('click', () => {
    if (isOff()) localStorage.removeItem('skipgc');
    else localStorage.setItem('skipgc', 't');
    show();
  });
})();
