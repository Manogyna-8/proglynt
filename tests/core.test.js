import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fresh,load,grade,finish,mark,matches,search,toggle,streak,dayKey,formatTime,timeLeft,selectQuestions,dailyQuestions,achievements,certificateEligible,isAnswered,isCorrect,answerText} from '../src/core.js';
const bank=JSON.parse(fs.readFileSync(new URL('../src/data/courses.json',import.meta.url)));
const questions=bank.flatMap(c=>c.topics.flatMap(t=>t.questions));
test('all 26 subjects, unique topic and question IDs, valid content',()=>{
 assert.equal(bank.length,26);
 const ids=new Set();
 for(const c of bank){assert.ok(c.topics.length>=3);for(const t of c.topics){assert.ok(t.lesson&&t.code&&t.output&&t.practice.answer&&t.interview.answer);assert.ok(!ids.has(t.id));ids.add(t.id);for(const q of t.questions){assert.ok(!ids.has(q.id));ids.add(q.id);assert.equal(new Set(q.options).size,q.options.length);assert.ok(isCorrect(q,q.answer),q.id);if(!q.format)assert.equal(q.options.length,4);assert.ok(q.explanation);assert.ok(["beginner","intermediate","advanced"].includes(q.level));}}}
 assert.equal(questions.length,684);
});
test('score correct, wrong and unanswered questions',()=>{
 const qs=questions.slice(0,3);
 assert.equal(grade(qs,{}),0);assert.equal(grade(qs,qs.map(q=>q.answer)),3);
 assert.equal(grade(qs,{0:qs[0].answer,1:(qs[1].answer+1)%4}),1);
});
test('attempt history, wrong answer, and successful revision',()=>{
 const qs=questions.slice(0,2),meta={title:'Java test'};
 let s=finish(fresh(),qs,[qs[0].answer,(qs[1].answer+1)%4],meta);
 assert.equal(s.attempts[0].score,1);assert.deepEqual(s.mistakes,[qs[1].id]);
 s=finish(s,[qs[1]],[qs[1].answer],{title:'Mistake revision'});
 assert.equal(s.mistakes.length,0);assert.equal(s.attempts.length,2);
});
test('reattempt records separate attempts',()=>{
 const q=questions[0];let s=finish(fresh(),[q],[(q.answer+1)%4],{title:'one'});
 s=finish(s,[q],[q.answer],{title:'one'});
 assert.equal(s.attempts.length,2);assert.equal(s.attempts[0].score,1);assert.equal(s.attempts[1].score,0);
});
test('saved progress and theme persist through JSON roundtrip',()=>{
 let s=mark(fresh(),'completed','java-1');s=mark(s,'completed','java-1');s=mark(s,'practice','java-1-p');s.theme='dark';
 assert.equal(s.completed.length,1);assert.deepEqual(load(JSON.stringify(s)),s);
});
test('corrupt or unavailable stored data defaults safely',()=>{
 assert.deepEqual(load('invalid'),fresh());assert.deepEqual(load(null),fresh());assert.deepEqual(load('{"completed":7}'),fresh());
});
test('coding practice normalizes harmless whitespace, respects case',()=>{
 assert.ok(matches(' [2,3] ','[2, 3]'));assert.ok(matches('select','SELECT',true));assert.equal(matches('false','False'),false);assert.equal(matches('2','3'),false);
});
test('search finds requested subject and multiple keywords',()=>{
 assert.ok(search(bank,'react').some(r=>r.course.id==='react'));
 assert.ok(search(bank,'Java arrays').some(r=>r.topic.id==='java-4'));
 assert.equal(search(bank,'xyzabc123').length,0);assert.equal(search(bank,'').length,0);
});
test('version 1 progress migrates without changing existing IDs or data',()=>{
 const s=load(JSON.stringify({completed:['java-1'],mistakes:['java-1-q1'],attempts:[{title:'Old',score:1,total:2}],practice:['java-1-p'],theme:'dark'}));
 assert.deepEqual(s.completed,['java-1']);assert.equal(s.attempts[0].title,'Old');assert.equal(s.theme,'dark');assert.deepEqual(s.bookmarks,[]);assert.deepEqual(s.notes,{});
});
test('custom quiz filters difficulty, limits count and randomizes without mutation',()=>{
 const before=questions.map(q=>q.id);
 const result=selectQuestions(questions,{level:'advanced',count:12},()=>.4);
 assert.equal(result.length,12);assert.ok(result.every(q=>q.level==='advanced'));assert.equal(new Set(result.map(q=>q.id)).size,12);assert.deepEqual(questions.map(q=>q.id),before);
 assert.equal(selectQuestions(questions,{level:'not-a-level',count:10}).length,0);
});
test('timer handles deadline and formatting',()=>{
 assert.equal(timeLeft(60000,0),60);assert.equal(timeLeft(60000,59600),1);assert.equal(timeLeft(60000,61000),0);assert.equal(formatTime(125),'2:05');
});
test('detailed result persists skipped, incorrect, time, and auto-submit data',()=>{
 const qs=questions.slice(0,3);const s=finish(fresh(),qs,{0:qs[0].answer,1:(qs[1].answer+1)%4},{title:'Timed quiz',autoSubmitted:true,elapsedSeconds:60,questionTimes:{0:20,1:20,2:20}});
 const a=s.attempts[0];assert.equal(a.score,1);assert.equal(a.skipped,1);assert.equal(a.incorrect,1);assert.equal(a.elapsedSeconds,60);assert.equal(a.details[2].answer,null);assert.equal(a.details[2].seconds,20);assert.equal(a.autoSubmitted,true);
});
test('daily challenge stable for date and daily completion requires perfect score',()=>{
 const day='2026-12-19',qs=dailyQuestions(questions,day);assert.equal(qs.length,5);assert.deepEqual(qs,dailyQuestions(questions,day));assert.notDeepEqual(qs,dailyQuestions(questions,'2026-12-20'));
 const s=finish(fresh(),qs,qs.map(q=>q.answer),{title:'Daily',daily:day});assert.deepEqual(s.daily,[day]);assert.equal(finish(fresh(),qs,{}, {daily:day}).daily.length,0);
});
test('local calendar streak does not inflate with duplicates or gaps',()=>{
 const now=new Date(2026,11,19,12);assert.equal(dayKey(now),'2026-12-19');assert.equal(streak(['2026-12-18','2026-12-18','2026-12-17'],now),2);assert.equal(streak(['2026-12-16'],now),0);
});
test('bookmarks, notes, flashcards and certificate gating',()=>{
 const c=bank[0];let s=toggle(fresh(),'bookmarks',c.topics[0].id);assert.equal(s.bookmarks.length,1);s.notes[c.topics[0].id]='Study';s=mark(s,'flashcards',c.topics[0].id);assert.deepEqual(load(JSON.stringify(s)),s);assert.equal(certificateEligible(s,c),false);
 s.completed=c.topics.map(t=>t.id);const qs=c.topics.flatMap(t=>t.questions);s=finish(s,qs,qs.map(q=>q.answer),{course:c.id,topic:'all'});assert.equal(certificateEligible(s,c),true);assert.ok(achievements(s,bank).find(a=>a.name==='Course finisher').earned);assert.equal(toggle(s,'bookmarks',c.topics[0].id).bookmarks.length,0);
});
test('mixed formats grade exact sets, sequences, short answers, and true/false',()=>{
 const qs=['fill','multi','order','truefalse'].map(f=>questions.find(q=>q.format===f));
 assert.equal(grade(qs,qs.map(q=>q.answer)),4);
 assert.equal(isCorrect(qs[1],[...qs[1].answer].reverse()),true);
 assert.equal(isCorrect(qs[2],[...qs[2].answer].reverse()),false);
 assert.equal(isAnswered(qs[2],[0]),false);
 assert.equal(isAnswered(qs[0],' '),false);
 const s=finish(fresh(),qs,qs.map(q=>q.answer),{title:'Mixed'});
 assert.equal(s.attempts[0].score,4);assert.deepEqual(s.attempts[0].details[1].answer,qs[1].answer);
 assert.equal(answerText(qs[2],qs[2].answer),qs[2].answer.map(i=>qs[2].options[i]).join(' → '));
 assert.ok(selectQuestions(questions,{format:'multi',count:10}).every(q=>q.format==='multi'));
});
test('Version 2 course eligibility remains after expansion',()=>{
 const c=bank.find(c=>c.id==='java');const s=fresh();s.completed=c.legacyV2.topics;s.attempts=[{course:c.id,topic:'all',score:c.legacyV2.questions,total:c.legacyV2.questions}];
 assert.equal(certificateEligible(s,c),true);
});
test('all subjects have expanded lesson material and additional interview prompts',()=>{
 for(const c of bank)for(const t of c.topics){assert.ok(t.examples?.length);assert.ok(t.interviews?.length);assert.ok(t.syntax);}
});
