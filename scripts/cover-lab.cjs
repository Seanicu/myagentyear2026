// Compatibility launcher for the unified editor.
require('./editor.cjs')
  .editor()
  .listen(Number(process.env.PORT || 4317), '127.0.0.1', function () {
    console.log('http://127.0.0.1:' + this.address().port + '/');
  });
