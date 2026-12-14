import {marked} from 'marked';
import DOMPurify from 'dompurify';

// Simple complexity notation, such as $O(n)$, remains readable without a math runtime.
marked.use({extensions:[{
 name:'inlineMath',level:'inline',
 start:src=>src.indexOf('$'),
 tokenizer(src){const m=/^\$([^$\n]+)\$/.exec(src);if(m)return {type:'inlineMath',raw:m[0],text:m[1]};},
 renderer(token){const span=document.createElement('span');span.className='math-inline';span.textContent=token.text;return span.outerHTML;}
}]});
window.renderTutorMarkdown = value => DOMPurify.sanitize(marked.parse(String(value || ''),{breaks:true,gfm:true}),{
 ALLOWED_TAGS:['p','br','strong','em','del','ul','ol','li','blockquote','pre','code','h1','h2','h3','h4','h5','h6','hr','table','thead','tbody','tr','th','td','span','a'],
 ALLOWED_ATTR:['href','title','class','start'],
 ALLOW_DATA_ATTR:false
});
