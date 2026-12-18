// Cerita & Cutscene Mabar (Tahap 3):
// - Cutscene pembuka khusus Si Terdampar (p2) & Kakek (p3)
// - Ending 1 & Ending 2 versi mabar (termasuk POV arwah Kakek di atas mulut gua)
// - Helper misi Palu untuk Si Terdampar (1 seng -> palu)
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var active = null; // { kind: 'intro'|'end', role, endKind, t, dur, subs, onDone }
  var hasHammer = false;

  function showSubs(list, t) {
    var st = '', so = 0;
    for (var i = 0; i < list.length; i++) {
      var q = list[i];
      if (t >= q.a && t <= q.b) {
        st = q.s.slice(0, Math.floor((t - q.a) * 24));
        so = Math.min(1, (q.b - t) / 0.5);
        break;
      }
    }
    var sub = $('introSub');
    if (sub) { sub.textContent = st; sub.style.opacity = so; }
  }

  function introP2Subs() {
    var mc = (window.Net && Net.getName('mc')) || 'Penambang';
    return [
      { a: 0.4, b: 3.8, s: 'Badai besar menghantam perahu layarku di tengah laut...' },
      { a: 4.1, b: 7.4, s: 'Ombak raksasa menghancurkan tiang layar. Semuanya menjadi gelap.' },
      { a: 8.2, b: 11.4, s: 'Aku terbangun terdampar di pasir pantai yang dingin.' },
      { a: 11.8, b: 15.2, s: 'Di sebelah kananku... sebuah kilatan cahaya ungu muncul!' },
      { a: 15.5, b: 18.8, s: mc + ' keluar dari portal itu. Aku segera membangunkannya.' }
    ];
  }

  function introP3Subs() {
    return [
      { a: 0.4, b: 4.0, s: 'Aku menatap permukaan air di dermaga... bayanganku sudah menua.' },
      { a: 4.4, b: 8.4, s: 'Rambutku memutih. Wajahku persis seperti Kakek yang dulu menolongku.' },
      { a: 8.8, b: 12.6, s: 'Sembilan tahun telah berlalu dalam lingkaran waktu yang sama.' },
      { a: 13.0, b: 16.2, s: 'Sekarang giliranku menunggu mereka di rumah tua ini...' }
    ];
  }

  function end1Subs(role) {
    var mc = (window.Net && Net.getName('mc')) || 'Penambang';
    var p2 = (window.Net && Net.getName('p2')) || 'Si Terdampar';
    if (role === 'mc') {
      return [
        { a: 0.4, b: 4.2, s: 'Aku melangkah masuk ke dalam portal ungu yang menyilaukan...' },
        { a: 4.8, b: 9.2, s: 'Getaran gua menghilang. Cahaya itu membawaku pulang dengan damai.' },
        { a: 9.8, b: 14.0, s: 'Aku tahu... di pulau itu, mereka juga akan menemukan jalan pulang.' }
      ];
    }
    return [
      { a: 0.4, b: 4.0, s: mc + ' menghilang ke dalam portal. Seketika getaran gua berhenti.' },
      { a: 4.4, b: 8.6, s: 'Aku dan ' + (role === 'p3' ? p2 : 'Kakek') + ' berjalan pulang ke rumah tua di tepi pantai.' },
      { a: 9.0, b: 13.4, s: 'Bersama-sama kami memperbaiki perahu kecil di dermaga hingga layak berlayar.' },
      { a: 13.8, b: 17.5, s: p2 + ' berlayar menjauh, sementara Kakek melambaikan tangan penuh haru.' }
    ];
  }

  function end2Subs(role) {
    var mc = (window.Net && Net.getName('mc')) || 'Penambang';
    var p2 = (window.Net && Net.getName('p2')) || 'Si Terdampar';
    if (role === 'p3') {
      return [
        { a: 0.4, b: 3.8, s: 'Tanah longsor menghantam mulut gua... aku melempar shotgun terakhirku.' },
        { a: 4.2, b: 8.2, s: 'Ruhku melayang perlahan ke atas mulut gua tambang.' },
        { a: 8.6, b: 13.2, s: 'Dari atas sana, kulihat ' + mc + ' dan ' + p2 + ' berjalan pulang bersama.' },
        { a: 13.8, b: 18.2, s: 'Kakek: "Akhirnya aku bebas dari time loop itu."' }
      ];
    }
    return [
      { a: 0.4, b: 3.6, s: mc + ': "Tidak! Aku tidak akan meninggalkanmu!"' },
      { a: 4.0, b: 7.8, s: 'Kami berlari keluar menuju mulut gua—BUMM! Tanah longsor menimpa Kakek!' },
      { a: 8.2, b: 12.2, s: mc + ' menangis sejadi-jadinya. ' + p2 + ' menepuk bahunya: "Yang sabar yaa... 😔"' },
      { a: 12.6, b: 16.6, s: 'Kami pulang membangun perahu bersama. Saatnya ' + p2 + ' berlayar pergi.' },
      { a: 17.0, b: 21.0, s: 'Beberapa hari kemudian, saat memancing, ' + mc + ' melihat dirinya menua seperti Kakek.' },
      { a: 21.4, b: 25.0, s: 'Seorang anak penambang masuk ke rumah. "Akhirnya kau datang juga, Nak..."' }
    ];
  }

  function startCutscene(kind, role, endKind, onDone) {
    var subs, dur;
    if (kind === 'intro') {
      if (role === 'p2') { subs = introP2Subs(); dur = 19.2; }
      else { subs = introP3Subs(); dur = 16.6; }
    } else {
      if (endKind === 1) { subs = end1Subs(role); dur = role === 'mc' ? 14.5 : 18.0; }
      else { subs = end2Subs(role); dur = role === 'p3' ? 19.0 : 25.6; }
    }
    active = { kind: kind, role: role, endKind: endKind || 1, t: 0, dur: dur, subs: subs, onDone: onDone };
    $('intro').classList.add('on');
    $('introBlack').style.opacity = kind === 'intro' ? 1 : 0;
    $('introText').textContent = '';
    $('introSub').textContent = '';
    $('introFlash').style.opacity = 0;
    $('hud').style.visibility = 'hidden';
  }

  function finish() {
    if (!active) return;
    var cb = active.onDone;
    active = null;
    $('intro').classList.remove('on');
    $('introBlack').style.opacity = 0;
    $('introFlash').style.opacity = 0;
    $('introSub').textContent = '';
    $('introText').textContent = '';
    $('scene').style.filter = '';
    $('hud').style.visibility = '';
    if (cb) cb();
  }

  function skip() {
    if (!active) return;
    finish();
  }

  function update(dt) {
    if (!active) return null;
    active.t += dt;
    var t = active.t, dur = active.dur, role = active.role;
    showSubs(active.subs, t);

    var bk = 0, fl = 0;
    if (active.kind === 'intro') {
      if (role === 'p2') {
        bk = t < 7.8 ? 0.92 - Math.abs(Math.sin(t * 2.1)) * 0.25 : Math.max(0, 1 - (t - 7.8) / 2.2);
        fl = t > 11.6 && t < 12.6 ? Math.max(0, 1 - Math.abs(t - 12.1) / 0.5) * 0.75 : 0;
      } else {
        bk = t < 1.2 ? 1 - t / 1.2 : (t > dur - 1.2 ? (t - (dur - 1.2)) / 1.2 : 0);
      }
    } else {
      bk = t < 0.8 ? 1 - t / 0.8 : (t > dur - 1.5 ? (t - (dur - 1.5)) / 1.5 : 0);
      if (active.endKind === 2 && t > 3.8 && t < 4.7) fl = Math.max(0, 1 - Math.abs(t - 4.2) / 0.45) * 0.65;
    }
    $('introBlack').style.opacity = Math.max(0, Math.min(1, bk));
    $('introFlash').style.opacity = Math.max(0, Math.min(1, fl));

    var W = window.World, C = window.Chunks;
    var cam = null;
    if (W && C) {
      var hs = C.at.house, dk = C.at.dock, bs = C.spawn(), mn = C.mine;
      if (active.kind === 'intro' && role === 'p2') {
        var by = W.height(bs[0], bs[1]);
        // Kamera bangun di pantai lalu menoleh ke kanan ~4m melihat MC keluar portal
        var pan = Math.min(1, Math.max(0, (t - 10.5) / 3.0));
        cam = [bs[0] + 4, by + 1.2 + pan * 0.4, bs[1] + 0.5, bs[0] + 4 * (1 - pan), by + 1.3, bs[1] - 4 + pan * 3];
      } else if (active.kind === 'intro' && role === 'p3') {
        var dy = W.height(dk.x, dk.z);
        cam = [dk.x + 2, dy + 2.2, dk.z + 8, dk.x, dy + 0.5, dk.z + 18];
      } else if (active.kind === 'end' && active.endKind === 2 && role === 'p3') {
        // POV arwah Kakek: kamera orang ketiga melayang tinggi di atas mulut gua
        var my = W.height(mn.x, mn.z);
        var rise = Math.min(1, Math.max(0, (t - 3.5) / 6.0));
        cam = [mn.x + Math.sin(t * 0.25) * 5, my + 4 + rise * 14, mn.z + 18 + rise * 12, mn.x, my + 1.5, mn.z + 36];
      } else if (active.kind === 'end' && active.endKind === 1 && role !== 'mc') {
        var hy = W.height(hs.x, hs.z);
        cam = [dk.x + 6, hy + 2.4, dk.z + 12, dk.x, hy + 0.8, dk.z + 24];
      }
    }

    if (t >= dur) {
      finish();
      return null;
    }
    return cam;
  }

  function reset() {
    hasHammer = false;
    active = null;
  }

  window.MpStory = {
    startIntro: function (role, onDone) { startCutscene('intro', role, 1, onDone); },
    startEnding: function (endKind, role, onDone) { startCutscene('end', role, endKind, onDone); },
    update: update,
    skip: skip,
    busy: function () { return !!active; },
    reset: reset,
    hasHammer: function () { return hasHammer; },
    giveHammer: function () { hasHammer = true; }
  };
})();
