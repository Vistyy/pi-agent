const prints = [['Harbor Mouth', 'harbor'], ['Split Ridge', 'ridge'], ['Night Ferry', 'ferry']];
const dataSource = prints.map(([title, file]) => ({ src: file + '.svg', alt: title, width: 900, height: 600 }));
const sheet = document.querySelector('.sheet');
for (const [index, [title, file]] of prints.entries()) {
  const button = document.createElement('button');
  const image = document.createElement('img');
  image.src = file + '.svg';
  image.alt = '';
  button.append(image, title);
  sheet.append(button);
  button.onclick = () => new PhotoSwipe({ index, dataSource }).init();
}
