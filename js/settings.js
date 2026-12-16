// Pengaturan: kualitas grafis & suasana menu (tersimpan di perangkat)
(function () {
  var KEY = 'tli_settings_v1';
  var data = { quality: 'sedang', mood: 'siang' };
  try {
    var s = JSON.parse(localStorage.getItem(KEY));
    if (s) {
      if (['rendah', 'sedang', 'tinggi', 'ultra'].indexOf(s.quality) > -1) data.quality = s.quality;
      if (s.mood === 'siang' || s.mood === 'senja' || s.mood === 'mendung') data.mood = s.mood;
    }
  } catch (e) {}
  var listeners = [];
  window.Settings = {
    data: data,
    set: function (k, v) {
      data[k] = v;
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
      listeners.forEach(function (f) { f(k, v); });
    },
    onChange: function (f) { listeners.push(f); }
  };
})();
