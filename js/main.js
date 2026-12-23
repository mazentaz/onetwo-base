// ONETWO BASE 見本サイト：スマホのメニューと、デモ申込フォームの動き
// 入力内容はどこにも送信・保存しません。
// （フォームに送信先がなく、送信ボタンはこのJavaScriptが動いた時だけ使えるようにしています）

(function () {
  // スマホのメニューの開け閉め
  var menuBtn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (menuBtn && nav) {
    var closeMenu = function () {
      nav.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.textContent = 'メニュー';
    };
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.textContent = open ? '閉じる' : 'メニュー';
    });
    // 画面を広げてメニューが常に表示される幅になったら、開閉の状態を元に戻す
    if (window.matchMedia) {
      var wide = window.matchMedia('(min-width: 821px)');
      var onWide = function (e) { if (e.matches) closeMenu(); };
      if (wide.addEventListener) wide.addEventListener('change', onWide);
      else if (wide.addListener) wide.addListener(onWide);
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.textContent = 'メニュー';
        menuBtn.focus();
      }
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.textContent = 'メニュー';
      }
    });
  }

  // デモ申込フォーム
  var form = document.getElementById('trial-form');
  if (!form) return;

  var dateInput = document.getElementById('date');
  var submitBtn = form.querySelector('button[type="submit"]');
  var pad = function (n) { return String(n).padStart(2, '0'); };

  // 「明日」の日付。このジムは日本の架空の店なので、見る人の端末の時刻ではなく、日本時間で決める。
  // ページを開きっぱなしで日付が変わっても合うよう、判定のたびに計算する
  function getMinDate() {
    // 日本時間の今日（端末の時刻や地域に左右されない）。年・月・日を部品として取り出す
    var y, m, d;
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric'
      }).formatToParts(new Date());
      parts.forEach(function (x) {
        if (x.type === 'year') y = +x.value;
        if (x.type === 'month') m = +x.value;
        if (x.type === 'day') d = +x.value;
      });
    } catch (e) { /* 下で計算し直す */ }
    if (!(y > 0 && m > 0 && d > 0)) {
      var j = new Date(Date.now() + 9 * 60 * 60 * 1000); // 日本時間 = UTC+9
      y = j.getUTCFullYear(); m = j.getUTCMonth() + 1; d = j.getUTCDate();
    }
    var tm = new Date(Date.UTC(y, m - 1, d + 1));
    return tm.getUTCFullYear() + '-' + pad(tm.getUTCMonth() + 1) + '-' + pad(tm.getUTCDate());
  }
  function isThursday(value) {
    var p = value.split('-');
    return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay() === 4; // 木曜は定休日（祝日でも休み）
  }
  dateInput.min = getMinDate();
  dateInput.addEventListener('focus', function () { dateInput.min = getMinDate(); });

  // メールの形：@の前後に文字があり、ドメインは「.」で区切られた空でない部分から成る
  var emailPattern = /^[^\s@,;.]+(\.[^\s@,;.]+)*@[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

  function setError(id, bad) {
    var el = document.getElementById(id);
    var field = el.closest('.field');
    field.classList.toggle('is-error', bad);
    el.setAttribute('aria-invalid', bad ? 'true' : 'false');
    // エラーが出ている時だけ、エラー文を入力欄の説明として結びつける（隠れた文を読み上げさせないため）
    var ids = (el.getAttribute('aria-describedby') || '').split(' ').filter(function (x) {
      return x && x !== id + '-error';
    });
    if (bad) ids.push(id + '-error');
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
    return bad;
  }

  var summaryEl = document.getElementById('form-summary');
  function updateSummary() {
    var n = form.querySelectorAll('.field.is-error').length;
    if (n === 0) { summaryEl.hidden = true; summaryEl.textContent = ''; return; }
    summaryEl.textContent = '入力を確認してください（' + n + '件）。各項目の下に出ている文を読んで、直してください。';
    summaryEl.hidden = false;
  }

  var checks = {
    name: function () { return form.elements.name.value.trim() === ''; },
    email: function () {
      var v = form.elements.email.value.trim();
      return !emailPattern.test(v) || !form.elements.email.checkValidity();
    },
    lesson: function () { return form.elements.lesson.value === ''; },
    date: function () {
      var v = form.elements.date.value;
      var msg = document.getElementById('date-error');
      if (v === '') { msg.textContent = '希望日を選んでください。'; return true; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { msg.textContent = '正しい日付を入力してください。'; return true; }
      if (v < getMinDate()) { msg.textContent = '明日以降の日を選んでください。'; return true; }
      if (isThursday(v)) { msg.textContent = '木曜は定休日です。別の日を選んでください。'; return true; }
      return false;
    },
    agree: function () { return !form.elements.agree.checked; }
  };

  // 直した入力は、すぐにエラー表示を更新する
  Object.keys(checks).forEach(function (id) {
    var el = document.getElementById(id);
    ['input', 'change'].forEach(function (ev) {
      el.addEventListener(ev, function () {
        if (el.closest('.field').classList.contains('is-error')) { setError(id, checks[id]()); updateSummary(); }
      });
    });
  });

  // JavaScriptが動いたので、送信ボタンを使えるようにする
  if (submitBtn) submitBtn.disabled = false;

  form.addEventListener('submit', function (e) {
    e.preventDefault(); // 送信しない

    var lesson = form.elements.lesson.value;
    var date = form.elements.date.value;
    var errors = Object.keys(checks).map(function (id) {
      return setError(id, checks[id]());
    });

    updateSummary();
    if (errors.indexOf(true) !== -1) {
      var first = form.querySelector('.is-error input, .is-error select');
      if (first) first.focus();
      return;
    }

    var rows = [
      ['希望のレッスン', lesson],
      ['希望日', date],
      ['格闘技の経験', form.elements.exp.value]
    ];
    var summary = document.getElementById('summary');
    summary.innerHTML = '';
    rows.forEach(function (r) {
      var dt = document.createElement('dt');
      var dd = document.createElement('dd');
      dt.textContent = r[0];
      dd.textContent = r[1];
      summary.appendChild(dt);
      summary.appendChild(dd);
    });

    form.reset();
    form.style.display = 'none';
    var done = document.getElementById('done');
    done.classList.add('is-show');
    done.focus();
  });
})();
