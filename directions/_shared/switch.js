// Review aid only: press 1 to 5 to jump between the five directions, 0 for the overview. Not part of any design.
const ORDER = ['1-cobalt', '2-folders', '3-engraved', '4-arena', '5-painted'];
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,[contenteditable]')) return;
  if (e.key === '0') location.href = '../';
  else if (ORDER[e.key - 1]) location.href = `../${ORDER[e.key - 1]}/`;
});
