import sharp from 'sharp';

const source = 'public/icon.svg';
const png = (size, name) => sharp(source, { density: 300 }).resize(size, size).png().toFile(`public/${name}`);

await Promise.all([
  png(192, 'pwa-192.png'),
  png(512, 'pwa-512.png'),
  png(180, 'apple-touch-icon.png'),
  // Maskable: Motiv verkleinert in der sicheren Zone
  sharp(source, { density: 300 })
    .resize(408, 408)
    .extend({ top: 52, bottom: 52, left: 52, right: 52, background: '#17734a' })
    .png()
    .toFile('public/maskable-512.png'),
]);
