import hljs from 'highlight.js/lib/core';
import java from 'highlight.js/lib/languages/java';
import python from 'highlight.js/lib/languages/python';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import csharp from 'highlight.js/lib/languages/csharp';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import sql from 'highlight.js/lib/languages/sql';
import go from 'highlight.js/lib/languages/go';
import php from 'highlight.js/lib/languages/php';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import bash from 'highlight.js/lib/languages/bash';
import http from 'highlight.js/lib/languages/http';
import 'highlight.js/styles/github-dark.css';
for(const [n,lang] of Object.entries({java,python,c,cpp,csharp,javascript,typescript,sql,go,php,xml,css,bash,http}))hljs.registerLanguage(n,lang);
const map={'Java':'java','Spring Boot':'java','Python':'python','C':'c','C++':'cpp','C#':'csharp','JavaScript':'javascript','React':'javascript','React.js':'javascript','Node.js':'javascript','TypeScript':'typescript','SQL':'sql','Go':'go','Golang':'go','PHP':'php','HTML':'xml','CSS':'css','Git & GitHub':'bash','Linux':'bash','REST APIs':'http','Machine Learning':'python','Artificial Intelligence':'python'};
export function highlighted(code,language){return map[language]?hljs.highlight(code,{language:map[language],ignoreIllegals:true}).value:null}
