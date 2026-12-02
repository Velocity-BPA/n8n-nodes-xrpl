const { src, dest } = require('gulp');

function buildIcons() {
  return src('nodes/**/*.{png,svg}', { allowEmpty: true }).pipe(dest('dist/nodes'));
}

exports['build:icons'] = buildIcons;
