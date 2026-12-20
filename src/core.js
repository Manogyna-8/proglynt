export const fresh = () => ({completed:[],attempts:[],mistakes:[],practice:[],theme:'light',bookmarks:[],notes:{},activity:[],daily:[],flashcards:[],lastLesson:null,projectDone:[],mockInterviews:[]});
export function load(raw) {
  try {
    const x=JSON.parse(raw); if(!x||typeof x!=='object')return fresh();
    return {...fresh(),...Object.fromEntries(['completed','attempts','mistakes','practice','bookmarks','activity','daily','flashcards','projectDone','mockInterviews'].filter(k=>Array.isArray(x[k])).map(k=>[k,x[k]])),lastLesson:typeof x.lastLesson==='string'?x.lastLesson:null,notes:x.notes&&typeof x.notes==='object'&&!Array.isArray(x.notes)?x.notes:{},theme:x.theme==='dark'?'dark':'light'};
  } catch {return fresh();}
}
export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export function streak(days,now=new Date()){let d=new Date(now),n=0;const set=new Set(days);if(!set.has(dayKey(d)))d.setDate(d.getDate()-1);while(set.has(dayKey(d))){n++;d.setDate(d.getDate()-1)}return n}
export function activity(state,date=new Date()){return {...state,activity:[...new Set([...state.activity,dayKey(date)])]}}
export function isAnswered(q,a){
 if(q.format==='fill')return typeof a==='string'&&a.trim().length>0;
 if(q.format==='multi')return Array.isArray(a)&&a.length>0&&new Set(a).size===a.length&&a.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length);
 if(q.format==='order')return Array.isArray(a)&&a.length===q.options.length&&new Set(a).size===a.length&&a.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length);
 return Number.isInteger(a)&&a>=0&&a<q.options.length;
}
export function isCorrect(q,a){
 if(!isAnswered(q,a))return false;
 if(q.format==='fill')return matches(a,q.answer,q.caseInsensitive===true);
 if(q.format==='multi')return [...a].sort((x,y)=>x-y).join(',')===[...q.answer].sort((x,y)=>x-y).join(',');
 if(q.format==='order')return a.join(',')===q.answer.join(',');
 return a===q.answer;
}
export function answerText(q,a){
 if(a===null||a===undefined||!isAnswered(q,a))return 'Not answered';
 if(q.format==='fill')return a;
 if(Array.isArray(a))return a.map(i=>q.options[i]).join(q.format==='order'?' → ':', ');
 return q.options[a]??'Not answered';
}
export function grade(questions,answers){return questions.reduce((n,q,i)=>n+(isCorrect(q,answers[i])?1:0),0)}
export function finish(state,questions,answers,meta){
  const score=grade(questions,answers), misses=new Set(state.mistakes);
  const answered=questions.filter((q,i)=>isAnswered(q,answers[i])).length;
  questions.forEach((q,i)=>isCorrect(q,answers[i])?misses.delete(q.id):misses.add(q.id));
  const result={...meta,score,total:questions.length,answered,incorrect:answered-score,skipped:questions.length-answered,date:new Date().toISOString(),details:questions.map((q,i)=>({id:q.id,answer:isAnswered(q,answers[i])?answers[i]:null,correct:isCorrect(q,answers[i]),seconds:meta.questionTimes?.[i]??0}))};
  return activity({...state,mistakes:[...misses],daily:meta.daily&&score===questions.length?[...new Set([...state.daily,meta.daily])]:state.daily,attempts:[result,...state.attempts]});
}
export function mark(state,key,id){return activity({...state,[key]:[...new Set([...state[key],id])]})}
export function toggle(state,key,id){return {...state,[key]:state[key].includes(id)?state[key].filter(x=>x!==id):[...state[key],id]}}
export function matches(value,expected,caseInsensitive=false){
  const normalize=v=>{const s=String(v).trim().replace(/\s+/g,' ').replace(/\s*,\s*/g,',');return caseInsensitive?s.toLowerCase():s;};
  return normalize(value)===normalize(expected);
}
export function search(bank,query){
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean); if(!terms.length)return [];
  return bank.flatMap(c=>c.topics.filter(t=>{const text=[c.name,c.id,t.title,t.lesson,t.code,t.interview.question].join(' ').toLowerCase();return terms.every(q=>text.includes(q));}).map(t=>({course:c,topic:t})));
}
export const formatTime=(seconds=0)=>{const s=Math.max(0,Math.floor(seconds));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
export const timeLeft=(deadline,now=Date.now())=>Math.max(0,Math.ceil((deadline-now)/1000));
export function shuffle(items,rng=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function selectQuestions(pool,{level='all',count=10,random=true,format='all'}={},rng=Math.random){let items=pool.filter(q=>(level==='all'||q.level===level)&&(format==='all'||(q.format||'mcq')===format));if(random)items=shuffle(items,rng);return items.slice(0,Math.max(0,Math.min(items.length,Number(count)||0)))}
export function dailyQuestions(pool,date=dayKey()){let seed=Array.from(date).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);const rng=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};return selectQuestions(pool,{count:5},rng)}
export const achievements=(s,bank)=>[
 {name:'First steps',desc:'Complete one lesson',earned:s.completed.length>=1},
 {name:'Quiz starter',desc:'Submit a quiz',earned:s.attempts.length>=1},
 {name:'Perfect score',desc:'Get every answer correct in a submitted quiz',earned:s.attempts.some(a=>a.score===a.total&&a.total>0)},
 {name:'Practice builder',desc:'Solve 5 distinct exercises',earned:s.practice.length>=5},
 {name:'Daily learner',desc:'Complete a daily challenge perfectly',earned:s.daily.length>=1},
 {name:'Three-day streak',desc:'Learn on 3 consecutive days',earned:streak(s.activity)>=3},
 {name:'Course finisher',desc:'Complete a full subject',earned:bank.some(c=>c.topics.every(t=>s.completed.includes(t.id))||c.legacyV2?.topics.every(id=>s.completed.includes(id)))}
];
export function certificateEligible(s,c){const required=c.topics.flatMap(t=>t.questions).length;const qualifies=n=>s.attempts.some(a=>a.course===c.id&&a.topic==='all'&&a.total>=n&&a.score/a.total>=.8);return (c.topics.every(t=>s.completed.includes(t.id))&&qualifies(required))||Boolean(c.legacyV2&&c.legacyV2.topics.every(id=>s.completed.includes(id))&&qualifies(c.legacyV2.questions))}
