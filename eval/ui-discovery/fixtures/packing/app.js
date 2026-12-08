const supplies = ['Compass', 'Water filter', 'Headlamp', 'Map case', 'First aid kit'];
const saved = JSON.parse(localStorage.getItem('kit') || 'null');
let order = saved?.order || supplies.slice();
let manifest = saved?.manifest || ['Compass', 'Headlamp', 'Map case'];
const catalog = document.querySelector('#supplies');
const host = document.querySelector('#manifest');
let loading;

function save() {
  localStorage.setItem('kit', JSON.stringify({ order, manifest }));
}

function grip() {
  const handle = document.createElement('span');
  handle.className = 'handle';
  handle.setAttribute('aria-hidden', 'true');
  handle.textContent = '⠿';
  return handle;
}

function showLoading() {
  if (loading) loading.destroy();
  const list = document.createElement('ol');
  host.replaceChildren(list);
  for (const name of manifest) {
    const item = document.createElement('li');
    item.dataset.id = name;
    item.append(grip(), name);
    list.append(item);
  }
  loading = new Sortable(list, {
    handle: '.handle',
    onEnd() { manifest = loading.toArray(); save(); }
  });
}

for (const name of order) {
  const item = document.createElement('li');
  const label = document.createElement('label');
  const check = document.createElement('input');
  item.dataset.id = name;
  check.type = 'checkbox';
  check.checked = manifest.includes(name);
  label.append(check, ' ' + name);
  item.append(grip(), label);
  catalog.append(item);
  check.onchange = () => {
    manifest = check.checked ? [...manifest, name] : manifest.filter(entry => entry !== name);
    save();
    showLoading();
  };
}
const inventory = new Sortable(catalog, {
  handle: '.handle',
  onEnd() { order = inventory.toArray(); save(); }
});
showLoading();
