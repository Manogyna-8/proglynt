import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
const bank=JSON.parse(fs.readFileSync(new URL('../src/data/courses.json',import.meta.url)));
const java=bank.find(c=>c.id==='java'),topic=java.topics[0];
const dir=new URL('../dist/',import.meta.url);
const html=fs.readFileSync(new URL('index.html',dir),'utf8');
const asset=html.match(/src="([^"]+\.js)"/)[1];
const script=fs.readFileSync(new URL(asset,dir),'utf8');
const pause=()=>new Promise(resolve=>setTimeout(resolve,35));
test('rendered React learning, quiz, score, revision, practice, theme and persistence',async()=>{
 const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'https://example.test/proglynt/#home',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,d=w.document;w.scrollTo=()=>{};
 const click=async el=>{assert.ok(el,'click target present');el.click();await pause()};
 const button=txt=>[...d.querySelectorAll('button')].find(b=>b.textContent.trim()===txt);
 const navigate=async hash=>{w.location.hash=hash;await pause();await pause()};
 const store=()=>JSON.parse(w.localStorage.getItem('proglynt-progress'));
 const setInput=(el,value)=>{Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}));};
 try{
  w.eval(script);await pause();assert.equal(d.querySelectorAll('.course').length,26);assert.ok(d.querySelector('.brand').textContent.includes('Proglynt.'));assert.match(html,/<title>Proglynt — Learn\. Practice\. Master\./);assert.equal(d.querySelector('.hero h1').textContent,'Learn. Practice. Master.');assert.equal(d.querySelector('.hero p').textContent,'Your journey to programming mastery.');
  await navigate('#learn/java/java-1');assert.ok(d.body.textContent.includes(topic.title));
  await click(button('Mark complete'));assert.ok(store().completed.includes(topic.id));
  await navigate('#quiz/java/java-1');
  for(let i=0;i<topic.questions.length;i++){
   const q=topic.questions[i],idx=i===0?(q.answer+1)%q.options.length:q.answer;
   if(q.format==='fill'){setInput(d.querySelector('input[aria-label="Type your answer"]'),q.answer);await pause()}else await click(d.querySelectorAll('input[type=radio]')[idx]);
   await click(button(i===topic.questions.length-1?'Submit quiz':'Next question'));
  }
  assert.equal(store().attempts[0].score,topic.questions.length-1);
  assert.equal(store().mistakes.length,1);
  assert.ok(d.body.textContent.includes('Answer review'));
  await click(button('Reattempt quiz'));assert.equal(d.querySelectorAll('input[type=radio]').length,4);
  await navigate('#mistakes/start');await click(d.querySelectorAll('input[type=radio]')[topic.questions[0].answer]);await click(button('Submit quiz'));
  assert.equal(store().mistakes.length,0);assert.equal(store().attempts.length,2);
  await navigate('#practice/java/java-1');
  setInput(d.querySelector('.answer-input'),topic.practice.answer);await pause();
  d.querySelector('.practice form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await pause();
  assert.ok(store().practice.includes(topic.practice.id));
  await navigate('#interview/java');assert.equal(d.querySelectorAll('details').length,java.topics.length);
  await navigate('#search/React');assert.ok(d.body.textContent.includes('Search results'));
  await click(button('☾ Dark mode'));assert.ok(d.body.classList.contains('dark'));assert.equal(store().theme,'dark');
  await navigate('#progress');assert.ok(d.body.textContent.includes('Mistake revision'));assert.ok(d.querySelector('tbody'));
 }finally{w.close()}
});
test('version 2 navigator, timer auto-submit, custom quiz and study tools',async()=>{
 const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'https://example.test/proglynt/#quiz/java/java-1',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,d=w.document;w.scrollTo=()=>{};w.confirm=()=>true;
 const click=async el=>{assert.ok(el,'click target present');el.click();await pause()};
 const btn=txt=>[...d.querySelectorAll('button')].find(b=>b.textContent.trim()===txt);
 const nav=async hash=>{w.location.hash=hash;await pause();await pause()};
 const store=()=>JSON.parse(w.localStorage.getItem('proglynt-progress'));
 const input=(el,val)=>{const proto=el.tagName==='TEXTAREA'?w.HTMLTextAreaElement.prototype:w.HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,val);el.dispatchEvent(new w.Event('input',{bubbles:true}));};
 try{
  let now=w.Date.now();w.Date.now=()=>now;w.eval(script);await pause();assert.ok(d.querySelector('.timer').textContent.includes('5:00'));
  await click(btn('☆ Mark for review'));assert.ok(d.querySelector('.question-buttons .flagged'));await click(d.querySelectorAll('.question-buttons button')[1]);assert.ok(d.body.textContent.includes('Question 2 of'));
  await click(d.querySelectorAll('input[type=radio]')[topic.questions[1].answer]);now+=301000;await new Promise(r=>setTimeout(r,350));assert.ok(d.body.textContent.includes('automatically submitted'));assert.equal(store().attempts[0].autoSubmitted,true);assert.equal(store().attempts[0].skipped,topic.questions.length-1);assert.equal(store().attempts[0].elapsedSeconds,300);assert.equal(store().attempts.length,1);
  await nav('#custom/java');assert.ok(d.body.textContent.includes('Build your quiz'));const selects=d.querySelectorAll('.quiz-settings select');selects[1].value='advanced';selects[1].dispatchEvent(new w.Event('change',{bubbles:true}));await pause();await click(btn('Start custom quiz'));assert.ok(d.querySelector('.quiz-card .tag').textContent.includes('advanced'));
  await nav('#learn/java/java-1');await click(btn('☆ Bookmark'));assert.ok(store().bookmarks.includes('java-1'));input(d.querySelector('textarea'),'Remember boolean literals');await pause();assert.equal(store().notes['java-1'],'Remember boolean literals');await nav('#saved');assert.ok(d.body.textContent.includes('Remember boolean literals'));
  await nav('#flashcards');await click(btn('Reveal answer'));await click(btn('Mark as known'));assert.ok(store().flashcards.includes('java-1'));
  await nav('#cheats');assert.ok(d.body.textContent.includes('Cheat sheets'));assert.equal(d.querySelectorAll('.list-card').length,java.topics.length);
  await nav('#daily');assert.ok(d.body.textContent.includes('5 questions'));await nav('#daily/start');assert.equal(d.querySelectorAll('.question-buttons button').length,5);
  await nav('#awards');assert.ok(d.body.textContent.includes('Achievements'));assert.equal(d.querySelectorAll('.award').length,7);assert.ok(d.body.textContent.includes('No certificates unlocked'));
 }finally{w.close()}
});
test('Version 3 learning tools and mixed questions render',async()=>{
 const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'https://example.test/proglynt/#home',runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window,d=w.document;w.scrollTo=()=>{};w.confirm=()=>true;
 const click=async(el)=>{assert.ok(el,'click target present');el.click();await pause()};
 const btn=txt=>[...d.querySelectorAll('button')].find(b=>b.textContent.trim()===txt);
 const nav=async(hash)=>{w.location.hash=hash;await pause();await pause()};
 const input=(el,val)=>{const proto=el.tagName==='TEXTAREA'?w.HTMLTextAreaElement.prototype:w.HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,val);el.dispatchEvent(new w.Event('input',{bubbles:true}));};
 try{
  w.eval(script);await pause();await nav('#learn/java/java-1');assert.ok(d.querySelector('.worked-example'));assert.ok(d.querySelector('.hljs span'));await nav('#home');assert.ok(d.body.textContent.includes('Continue learning'));
  assert.ok(!d.querySelector('a[href="#projects"]'));assert.ok(!d.querySelector('a[href="#dsa-lab"]'));assert.ok(!d.querySelector('a[href="#web-lab"]'));assert.ok(!d.querySelector('a[href="#sql-lab"]'));await nav('#roadmaps');assert.equal(d.querySelectorAll('.roadmap').length,3);
  await nav('#custom/java');const format=d.querySelectorAll('.quiz-settings select')[2];format.value='multi';format.dispatchEvent(new w.Event('change',{bubbles:true}));await pause();await click(btn('Start custom quiz'));assert.ok(d.querySelectorAll('.options input[type=checkbox]').length>=2);await click(d.querySelectorAll('.options input')[0]);await click(d.querySelectorAll('.options input')[1]);await click(btn('Submit quiz'));assert.ok(d.body.textContent.includes('Answer review'));
  await nav('#mocks');await click(btn('Start mock test'));assert.equal(d.querySelectorAll('.question-buttons button').length,25);
  await nav('#mock-interview');await click(btn('Start mock interview'));input(d.querySelector('textarea'),'Test answer');await pause();await click(btn('Reveal reference answer'));await click(btn('Understood'));assert.ok(d.body.textContent.includes('Question 2 of'));
 }finally{w.close()}
});

test('legacy progress is copied to the new storage key without overwriting newer progress',async()=>{
 const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'https://example.test/proglynt/#home',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;w.scrollTo=()=>{};
 const oldKey=w.atob('Y29kZXZlcnNlLXYx');
 try{
  w.localStorage.setItem(oldKey,JSON.stringify({completed:['java-1'],theme:'dark',notes:{'java-1':'Existing note'}}));
  w.eval(script);await pause();
  const migrated=JSON.parse(w.localStorage.getItem('proglynt-progress'));
  assert.deepEqual(migrated.completed,['java-1']);assert.equal(migrated.theme,'dark');assert.equal(migrated.notes['java-1'],'Existing note');
  assert.ok(w.localStorage.getItem(oldKey),'previous progress remains as a backup');
 }finally{w.close()}
 const second=new JSDOM('<!doctype html><div id="root"></div>',{url:'https://example.test/proglynt/#home',runScripts:'outside-only',pretendToBeVisual:true});
 const v=second.window;v.scrollTo=()=>{};
 try{
  v.localStorage.setItem(oldKey,JSON.stringify({completed:['java-1']}));
  v.localStorage.setItem('proglynt-progress',JSON.stringify({completed:['python-1']}));
  v.eval(script);await pause();
  assert.deepEqual(JSON.parse(v.localStorage.getItem('proglynt-progress')).completed,['python-1']);
 }finally{v.close()}
});
