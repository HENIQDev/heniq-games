import { boot } from './app/boot.js';

boot().catch((e) => {
  const root = document.getElementById('app');
  root.textContent = 'うまく起動できませんでした。ページを再読み込みしてください。';
  console.error(e);
});
