/* 配信用・操作用で共通の処理 */
var FUMI = (function () {
  var API = 'https://script.google.com/macros/s/AKfycbx0tZV4sz_mDfZ7z80DJ2yFG4LYjLJ5aAV8T1rwx52YljSUhWcrJaSUmP3-Tura4xqpUg/exec';
  // 襲の色目。[表の色, 裏の色]
  var KASANE = { '若草': ['#D5E5C3', '#5E9350'], '藤': ['#DCD0E8', '#86A64C'], '女郎花': ['#F3E190', '#6F9A58'], '雪の下': ['#FDFDFB', '#D9718C'] };
  var KAZU = '〇一二三四五六七八九十';
  var key = decodeURIComponent(location.hash.slice(1));

  function call(action, extra) {
    var body = { action: action, key: key };
    for (var k in extra || {}) body[k] = extra[k];
    return fetch(API, { method: 'POST', body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.error || 'うまく通信できませんでした。');
        return res;
      });
  }

  // いま出す台本を <script> で読む（OBS のブラウザソースでは fetch が通らないことがあるため）
  var n = 0;
  function now() {
    return new Promise(function (ok, ng) {
      var name = '__fumi' + (++n) + '_' + Date.now(), s = document.createElement('script');
      var done = function () { delete window[name]; s.remove(); clearTimeout(timer); };
      var timer = setTimeout(function () { done(); ng(new Error('応答がありません')); }, 10000);
      window[name] = function (res) {
        done();
        if (res && res.ok) ok(res); else ng(new Error((res && res.error) || 'うまく通信できませんでした。'));
      };
      s.onerror = function () { done(); ng(new Error('読み込めませんでした')); };
      s.src = API + '?action=now&key=' + encodeURIComponent(key) + '&callback=' + name + '&t=' + Date.now();
      document.head.appendChild(s);
    });
  }

  function paper() {
    var div = document.createElement('div');
    div.className = 'fumi';
    div.setAttribute('aria-hidden', 'true');
    div.innerHTML =
      '<div class="omote"><svg viewBox="0 0 327 427" preserveAspectRatio="none">' +
      '<path fill="#8FB0CC" opacity=".55" d="M0 0h327v26c-18 12-34 2-50 8s-26 16-48 10-32-12-54-4-34 14-56 4-36-6-56 4-40 4-63-6z"/>' +
      '<path fill="#A48DBB" opacity=".5" d="M0 427h327v-30c-20-8-38 2-58-4s-30-14-54-6-34 8-58 0-36-2-54 6-30-2-48-4-36 4-55 10z"/>' +
      '<g fill="#C9A24B"><path d="M286 12l7 3-3 6-7-3zM262 20l4 1-1 5-4-1zM304 22l4 2-2 4-4-2zM236 9l5 2-2 4-5-2zM32 404l7-2 2 6-7 2zM58 412l4 2-2 4-4-2zM84 405l6-1 1 5-6 1zM112 415l4 1-1 4-4-1z"/></g>' +
      '</svg><div class="hon"></div><div class="maki"></div><div class="na"></div><div class="ate">読み手　雨峰あまね</div></div>';
    return div;
  }

  function fits(hon) { return hon.scrollWidth <= hon.clientWidth + 1 && hon.scrollHeight <= hon.clientHeight + 1; }

  // 文字の大きさを決め、入りきらなければページに分ける
  function layout(hon, text, max, min) {
    var size = max;
    hon.style.fontSize = size + 'px';
    hon.textContent = text;
    while (size > min && !fits(hon)) { size -= 1; hon.style.fontSize = size + 'px'; }
    if (fits(hon)) return [text];

    var pages = [], rest = Array.from(text);
    while (rest.length) {
      var lo = 1, hi = rest.length;
      while (lo < hi) { // 入る最大の文字数を探す
        var mid = Math.ceil((lo + hi) / 2);
        hon.textContent = rest.slice(0, mid).join('');
        if (fits(hon)) lo = mid; else hi = mid - 1;
      }
      var cut = lo;
      if (lo < rest.length) { // 改行や句読点のところで切る
        for (var i = lo - 1; i > lo * 0.6; i--) {
          if (/[\n。！？!?」』、]/.test(rest[i])) { cut = i + 1; break; }
        }
      }
      pages.push(rest.slice(0, cut).join('').replace(/\n+$/, ''));
      rest = rest.slice(cut);
      while (rest[0] === '\n') rest.shift();
    }
    return pages;
  }

  function kazu(n) { return n <= 10 ? KAZU[n] : String(n); }

  // 紙に台本を書く。now は受付側から届く {script, name, paper, page}
  function render(el, now) {
    var k = KASANE[now.paper] || KASANE['雪の下'];
    el.style.setProperty('--omote', k[0]);
    el.style.setProperty('--ura', k[1]);
    var hon = el.querySelector('.hon');
    var pages = layout(hon, now.script, 58, 27);
    var page = Math.min(now.page || 0, pages.length - 1);
    hon.textContent = pages[page];
    el.querySelector('.na').textContent = '作　' + now.name;
    el.querySelector('.maki').textContent =
      pages.length > 1 ? kazu(page + 1) + '／' + kazu(pages.length) + (page < pages.length - 1 ? '　つづく' : '') : '';
    return { pages: pages.length, page: page };
  }

  return { key: key, call: call, now: now, paper: paper, render: render };
})();
