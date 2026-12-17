'use strict';

const riddles = [
  { verse:'Сказки, комиксы, стишки\nТам стоят в одном ряду.\nГде ты ищешь дома книжки?\nТам подсказку и найди.', place:'Книжная полка', location:'рядом с книгами на полке или в коробке с книгами', match:/полк|стеллаж|книжн\w* шкаф|шкаф|книг|книжк|библиотек/u, star:[13,21], alt:'Снегирь на заснеженной рябине у деревни' },
  { verse:'На кровати я лежу,\nТвою голову держу.\nМягкая, в наволочке.\nДогадался, кто я?', place:'Подушка', location:'под подушкой на кровати', match:/подуш|подушеч/u, star:[90,27], alt:'Зайчонок лепит снеговика' },
  { verse:'Улыбнёшься — я в ответ\nПовторю улыбку.\nРуку вверх поднимешь ты —\nИ моя рука взлетит.\nГде увидишь ты себя?', place:'Зеркало', location:'на раме или рядом с зеркалом', match:/зеркал|отражен/u, star:[11,76], alt:'Медвежонок с фонарём у избушки' },
  { verse:'У меня есть спинка,\nНо я не зверёк.\nТы садишься на меня,\nЧтобы отдохнуть чуток.', place:'Стул', location:'на сиденье стула', match:/стул|стуль|кресл|диван/u, star:[87,86], alt:'Белочка вяжет красный бант на ёлке' },
  { verse:'Даже летом в нём прохладно.\nТам стоят сыр и молоко.\nОтгадай, что за шкафчик,\nВ котором всегда холодно.', place:'Холодильник', location:'снаружи на дверце холодильника', match:/холодильник|морозил/u, star:[76,15], alt:'Два снегиря у новогоднего фонаря' },
  { verse:'Кубики и мягкий мишка\nПосле игр идут домой.\nГде ты прячешь их до завтра?\nТам и ждёт подарок твой!', place:'Коробка или корзина с игрушками', location:'в коробке или корзине с игрушками', match:/короб|корзин|ящик|контейнер|игруш|сундук/u, star:[18,83], alt:'Зайчонок и медвежонок катятся на санках' },
];

const storageKey = 'ded-moroz-quest-v1';
const initial = () => ({ step:0, stars:[], view:'letter' });
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Number.isInteger(saved.step) && saved.step >= 0 && saved.step < riddles.length && Array.isArray(saved.stars) && ['letter','game','finish'].includes(saved.view)) {
      return { step:saved.step, stars:[...new Set(saved.stars.filter(i => Number.isInteger(i) && i >= 0 && i < riddles.length))], view:saved.view };
    }
  } catch { /* The quest can still be played when browser storage is unavailable. */ }
  return null;
}
function save() {
  try { localStorage.setItem(storageKey,JSON.stringify(state)); } catch { /* Storage is optional. */ }
}

const app=document.querySelector('#app');
const welcome=app.innerHTML;
const narrationButton='<button class="secondary narration" data-action="narration">Послушать Деда Мороза</button>';
function dedCall(asset,description,version='') {
  return `<section class="ded-call" aria-label="Видеозвонок от Деда Мороза" data-call-state="incoming">
          <div class="call-top">
            <strong>Дед Мороз</strong>
            <span class="call-status" role="status">Входящий видеозвонок</span>
          </div>
          <video class="call-picture" src="assets/${asset}.mp4${version}" poster="assets/${asset}-poster.webp" width="960" height="540" preload="metadata" playsinline aria-label="${description}" disablepictureinpicture></video>
          <div class="call-actions">
            <button type="button" class="call-button" data-action="narration"><span aria-hidden="true" class="call-handset">☎</span><span class="call-label">Ответить на звонок</span></button>
          </div>
        </section>`;
}
function stampArc(label,start,end) {
  return Array.from(label,(letter,index)=>{
    const angle=start+(end-start)*index/(label.length-1);
    return letter===' ' ? '' : `<span style="--angle:${angle}deg">${letter}</span>`;
  }).join('');
}
const postmarkTop=stampArc('ПОЧТА ДЕДА МОРОЗА',-67,67);
const postmarkBottom=stampArc('ВЕЛИКИЙ УСТЮГ',235,125);
let state=load() ?? initial();
let hasProgress=Boolean(load());
let screen='home';

function render(view,focus=true) {
  screen=view;
  if (['letter','game','finish'].includes(view)) {
    state.view=view;
    hasProgress=true;
    save();
  }
  switch(view) {
    case 'home':
      app.innerHTML=welcome;
      if(hasProgress && state.view!=='finish') {
        const button=app.querySelector('[data-action="letter"]');
        button.dataset.action='resume';
        button.textContent='Продолжить квест';
        if(state.view==='game') button.insertAdjacentHTML('afterend',' <button class="plain" data-action="restart">Начать заново</button>');
      }
      break;
    case 'guide':
      app.innerHTML=`<section class="paper guide">
        <p class="eyebrow">Инструкция перед игрой</p><h1 tabindex="-1">Для родителей</h1>
        <p>Домашний новогодний квест для детей 5–8 лет.</p>
        <p>Спрячьте подарок в коробке или корзине с игрушками. Если он большой, оставьте там записку с местом, где он ждёт ребёнка.</p>
        <p>Покажите письмо, затем открывайте загадки по одной. Пусть ребёнок сначала отгадает предмет, а потом найдёт его дома. Когда место найдено, нажмите «Следующая загадка». Для игры с телефона раскладывать карточки не нужно.</p>
        <h2>Угощения и следы Деда Мороза</h2>
        <p>На каждой остановке, где ребёнок получает следующую загадку, можно оставить небольшой сюрприз. Положите рядом конфету или мандарин, а для сказочной подсказки вырежьте из бумаги следы валенок и проложите их к тайнику. Можно чередовать угощения и следы по маршруту.</p>
        <h2>Маршрут и ответы</h2><ol>${riddles.map(r=>`<li><strong>${r.place}</strong> — ${r.location}.</li>`).join('')}</ol>
        <h2>Золотые звёздочки</h2><p>На каждой иллюстрации спрятана одна звёздочка. Всего их шесть. Ребёнок может нажать на звёздочку, чтобы собрать её. Это мини-игра по желанию. Место следующей подсказки определяет ответ на загадку. Например, если ответ «подушка», ищите под подушкой.</p>
        <p>Если нужного предмета дома нет, можно поставить его рисунок в удобном месте. Для бумажной игры используйте страницы 3–6 PDF.</p>
        <div class="actions"><button class="primary" data-action="resume">${hasProgress && state.view==='game' ? 'Продолжить квест' : 'К письму'}</button><a class="secondary" href="assets/kvest.pdf" download="Naydi_podarok_Deda_Moroza.pdf">Скачать PDF</a></div>
      </section>`;
      break;
    case 'letter':
      app.innerHTML=`<section class="paper story">
        <p class="eyebrow">Письмо</p><h1 tabindex="-1">От Деда Мороза</h1>
        ${dedCall('ded-moroz-call','Дед Мороз с новогодним подарком','?v=4')}
        <p>Привет, мой юный помощник!</p>
        <p>Я спрятал для тебя подарок и оставил шесть загадок. Каждая подскажет, куда идти дальше. Если заметишь на картинке маленькую золотую звезду, нажми на неё.</p>
        <p>Начинай с первой загадки. Удачи!</p>
        <div class="letter-signoff">
          <p class="letter-signature">Дед Мороз</p>
          <div class="letter-seal" role="img" aria-label="Печать Деда Мороза">
            <span class="postmark-arc postmark-top" aria-hidden="true">${postmarkTop}</span>
            <img class="postmark-portrait" src="assets/ded-moroz-postmark.webp" width="320" height="320" alt="">
            <span class="postmark-arc postmark-bottom" aria-hidden="true">${postmarkBottom}</span>
          </div>
        </div>
        <button class="primary" data-action="first">К первой загадке</button>
      </section>`;
      break;
    case 'game': {
      const r=riddles[state.step];
      const found=state.stars.includes(state.step);
      app.innerHTML=`<section class="paper game">
        <div class="hud"><p class="eyebrow">Новогодний квест</p><span class="counter" id="counter">★ ${state.stars.length} из 6</span></div>
        <h1 tabindex="-1">Загадка ${state.step+1} из 6</h1>
        <figure class="art" aria-busy="true"><img src="assets/${state.step+1}.webp" alt="${r.alt}" width="504" height="504">
          <button type="button" class="star" style="left:${r.star[0]}%;top:${r.star[1]}%" aria-label="Золотая звёздочка" aria-pressed="${found}" data-action="star"><span aria-hidden="true">★</span></button>
        </figure>
        <p class="star-note" id="star-note" aria-live="polite">${found ? 'Звёздочка найдена!' : 'Найди звёздочку на картинке, если хочешь.'}</p>
        <p class="verse">${r.verse}</p>
        ${narrationButton}
        <form id="guess" class="guess"><label for="answer">Твой ответ</label><input id="answer" name="answer" type="text" autocomplete="off" maxlength="80" placeholder="Напиши, что это"><button class="secondary">Проверить</button></form>
        <p class="feedback" id="feedback" aria-live="polite"></p>
        <div class="actions"><button class="secondary" data-action="back">Назад</button><button class="primary" data-action="next">${state.step===5 ? 'Финальная записка' : 'Следующая загадка'}</button></div>
      </section>`;
      const illustration=app.querySelector('.art');
      illustration.querySelector('img').decode().catch(()=>{
        illustration.classList.add('art-error');
      }).finally(()=>{
        illustration.removeAttribute('aria-busy');
      });
      break;
    }
    case 'finish':
      app.innerHTML=`<section class="paper story finish">
        <p class="eyebrow">Финальная записка</p><h1 tabindex="-1">Подарок найден!</h1>
        ${dedCall('ded-moroz-final-call','Дед Мороз поздравляет с найденным подарком','?v=3')}
        <p>Ты разгадал все загадки и нашёл мой тайник! Твой подарок уже рядом. Открывай его и загадывай новогоднее желание.</p><p class="signed">Дед Мороз</p>
        ${state.stars.length ? `<p class="counter">★ Звёздочки: ${state.stars.length} из 6</p>` : ''}
        <section class="finale-song" aria-labelledby="finale-song-title">
          <h2 id="finale-song-title">Звезда, гори!</h2>
          <video class="song-picture" src="assets/quest-song.mp4?v=2" poster="assets/quest-song-poster.webp?v=2" width="960" height="540" preload="none" playsinline aria-label="Дед Мороз, дети и зверята водят хоровод под песенку «Звезда, гори!»" disablepictureinpicture></video>
          <button type="button" class="secondary" data-action="song">Смотреть клип</button>
          <details>
            <summary>Слова песенки</summary>
            <p>Снег кружится за окном,<br>Мы по звёздочкам идём.<br>Шесть загадок разгадали<br>И подарок отыскали!</p>
            <p>Раз, два, три — звезда, гори!<br>Дед Мороз, на нас смотри!<br>Ёлка светится огнями,<br>Новый год встречайте с нами!</p>
          </details>
        </section>
        <div class="actions"><button class="primary" data-action="restart">Сыграть ещё раз</button><button class="secondary" data-action="back">К последней загадке</button></div>
      </section>`;
      break;
  }
  const clip=view==='game' ? `riddle-${state.step+1}` : ['letter','finish'].includes(view) ? view : null;
  const video=app.querySelector('.ded-call video');
  questAudio.show(clip,focus,video,app.querySelector('.song-picture'));
  if(focus) {
    app.querySelector('h1')?.setAttribute('tabindex','-1');
    app.querySelector('h1')?.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-action], .guide a[download]');
  if(!button) return;
  if(!['sound','narration','song','star'].includes(button.dataset.action)) questAudio.playEffect('tap');
  switch(button.dataset.action) {
    case 'sound': questAudio.toggle(); break;
    case 'narration': questAudio.replay(); break;
    case 'song': questAudio.song(); break;
    case 'home': render('home'); break;
    case 'guide': render('guide'); break;
    case 'letter': render('letter'); break;
    case 'resume': render(state.view==='finish' ? 'letter' : state.view); break;
    case 'restart': state=initial(); render('letter'); break;
    case 'first': state.step=0; render('game'); break;
    case 'next':
      if(state.step===riddles.length-1) render('finish');
      else { state.step++; render('game'); }
      break;
    case 'back':
      if(screen==='finish') render('game');
      else if(state.step>0) { state.step--; render('game'); }
      else render('letter');
      break;
    case 'star':
      if(state.stars.includes(state.step)) break;
      questAudio.playEffect('star');
      state.stars.push(state.step);
      save();
      button.setAttribute('aria-pressed','true');
      app.querySelector('#counter').textContent=`★ ${state.stars.length} из 6`;
      app.querySelector('#star-note').textContent='Звёздочка найдена!';
      break;
  }
});
app.addEventListener('submit',event=>{
  if(event.target.id!=='guess') return;
  event.preventDefault();
  const answer=new FormData(event.target).get('answer').toLowerCase().trim();
  const r=riddles[state.step];
  const feedback=app.querySelector('#feedback');
  const ok=r.match.test(answer);
  questAudio.playEffect(ok && !feedback.classList.contains('correct') ? 'correct' : 'tap');
  feedback.classList.toggle('correct',ok);
  feedback.textContent=ok ? `Верно! Загляни туда: ${r.location}.` : answer ? 'Пока не угадал. Прочитай загадку ещё раз или попроси подсказку у взрослого.' : 'Напиши свой ответ, чтобы проверить.';
});
render('home',false);
