require('../scripts/i18n-env.cjs');
const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');
const render=require('../extension/dil-render');const api=require('../extension/fast-text');
// Formats found by surveying 68 real conversations (Oct 2026). Shapes copy the
// real componentResults / content_references; values are shortened.
const exec=(code,scope)=>vm.runInNewContext(code,{...scope},{timeout:1000});
const run=(body,{results={},required=[],refs=[],widgets={}}={})=>render.evaluate({code:`DIL.render(__dil.jsx(()=>${body}))`,constants:{},appData:{opGenui:{componentResults:results}},requiredComponents:required,clientDefinedWidgets:widgets,contentReferences:refs},exec);
const md=tree=>render.segments(tree).map(s=>render.toMarkdown(s.tree)).join('\n\n');

test('Entity keeps the name in the sentence',()=>{
  const tree=run(`__dil.jsx("text",null,"课程来自 ",__dil.jsx(Entity,{"category":"organization","value":"MIT OCW","__resolutionId":"e1"}),"。")`,{results:{e1:{componentName:'Entity',status:'resolved',state:{value:'MIT OpenCourseWare (OCW)'}}},required:['Entity']});
  assert.equal(md(tree),'课程来自 MIT OpenCourseWare (OCW)。');
});
test('Entity: a place with its address opens the map where the card is drawn; in Markdown it stays a name',()=>{
  const tree=run(`__dil.jsx("title",null,__dil.jsx(Entity,{"value":"Cafe","__resolutionId":"e1"}))`,{results:{e1:{componentName:'Entity',status:'resolved',state:{value:'Hedge Coffee',action_payload:{query:'Hedge Coffee',extraParams:{address:'434 Shotwell St, San Francisco'}}}}},required:['Entity']});
  assert.equal(md(tree),'### Hedge Coffee');
  assert.match(render.toHtml(tree,{live:true}),/<a class="link" href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&amp;query=Hedge%20Coffee%2C%20434%20Shotwell%20St%2C%20San%20Francisco"[^>]*>Hedge Coffee<\/a>/);
});
test('AsyncImage and AsyncImageGroup become Markdown images of their resolved content URLs',()=>{
  const results={a:{componentName:'AsyncImage',status:'resolved',state:{images:[{url:'https://ocw.mit.edu/x',content_url:'https://images.openai.com/one',title:'Lecture'}]}},
    g:{componentName:'AsyncImageGroup',status:'resolved',state:{images:[{url:'https://p/1',content_url:'https://images.openai.com/g1'},{url:'https://p/2',content_url:'https://images.openai.com/g2'}]}},
    f:{componentName:'AsyncImage',status:'failed',state:{}}};
  const tree=run(`__dil.jsx(__dil.Fragment,null,__dil.jsx(AsyncImage,{"query":"chalkboard","__resolutionId":"a"}),__dil.jsx(AsyncImageGroup,{"query":"boards","__resolutionId":"g"}),__dil.jsx(AsyncImage,{"query":"x","__resolutionId":"f"}))`,{results,required:['AsyncImage','AsyncImageGroup']});
  const segs=render.segments(tree);assert.ok(segs.every(s=>s.kind==='md'));
  assert.equal(md(tree),'![Lecture](https://images.openai.com/one)\n\n![boards|200](https://images.openai.com/g1) ![boards|200](https://images.openai.com/g2)');
  // Only content URLs are downloaded, never the web pages the images came from.
  assert.deepEqual(api.dilImageUrls({appData:{opGenui:{componentResults:results}}}).sort(),['https://images.openai.com/g1','https://images.openai.com/g2','https://images.openai.com/one']);
});
test('file and memory citations, quizzes and unknown widgets keep readable text',()=>{
  const results={fc:{componentName:'FileCite',status:'resolved',state:{file_name:'Lab06v5.doc'}},mc:{componentName:'MemoryCite',status:'resolved',state:{}},
    q:{componentName:'LearningQuiz',status:'resolved',state:{questions:[{prompt:'400 W 运行 2 小时产生多少电能？',options:[{value:'A',label:'8.0 kWh'},{value:'B',label:'0.8 kWh',feedback:'0.4 × 2 = 0.8 kWh。'}],correct_values:['B']}]}}};
  const tree=run(`__dil.jsx(__dil.Fragment,null,__dil.jsx("text",null,"见实验讲义",__dil.jsx(FileCite,{"ref":"turn0file0","__resolutionId":"fc"}),__dil.jsx(MemoryCite,{"__resolutionId":"mc"}),"。"),__dil.jsx(LearningQuiz,{"title":"太阳能发电量计算","__resolutionId":"q"}),__dil.jsx(JobsWidget,{"role_summary":"2027 年平台工程实习","__resolutionId":"j"}))`,{results,required:['FileCite','MemoryCite','LearningQuiz','JobsWidget']});
  const out=md(tree);
  assert.match(out,/^见实验讲义（文件：Lab06v5\.doc）。$/m);
  assert.match(out,/\*\*太阳能发电量计算\*\*\n\n1\. 400 W 运行 2 小时产生多少电能？\n\n- \( \) A\. 8\.0 kWh\n- \( \) B\. 0\.8 kWh\n\n答案：B。0\.4 × 2 = 0\.8 kWh。/);
  assert.match(out,/〔JobsWidget：2027 年平台工程实习〕/);
  assert.equal(render.segments(tree).filter(s=>s.kind==='card').length,1);
});
test('form controls are visible in cards and readable in Markdown',()=>{
  const tree=run(`__dil.jsx("box",{"border":true},__dil.jsx("form",{"gap":2},__dil.jsx("label",null,"平均电流 (mA)"),__dil.jsx("input",{"value":"","placeholder":"输入答案"}),__dil.jsx("textarea",{"rows":4,"placeholder":"写下推导"}),__dil.jsx("row",null,__dil.jsx("favicon",{"url":"https://studentaid.gov"}),__dil.jsx("spacer",null),__dil.jsx("pressable",null,__dil.jsx("text",null,"提交")))))`);
  const html=render.toHtml(tree);
  assert.match(html,/<span class="input">输入答案<\/span><span class="input input-area">写下推导<\/span>/);assert.match(html,/<div style="flex:1 1 auto"><\/div>/);
  assert.match(md(tree),/平均电流 \(mA\)［输入框：输入答案］［输入框：写下推导］/);assert.match(md(tree),/提交/);
});
test('learning blocks keep their formula and description',()=>{
  const refs=[{type:'client_defined_widget',category:'learning_block',data:{content:'I = \\frac{V}{R}',content_type:'canonical_formula',widget_type:'learning_viz'},matched_text:"Explains voltage, current, and resistance in Ohms law.\n\n初始值:\n- voltage: 12"}];
  const tree=run(`__dil.jsx(__dil.Fragment,null,__dil.jsx("text",null,"欧姆定律："),__dil.jsx("__chatgptClientDefinedWidget",{"invocationId":"w1"}))`,{refs,widgets:{w1:{status:'resolved',refIndex:0}}});
  assert.equal(md(tree),'欧姆定律：\n\n$$\nI = \\frac{V}{R}\n$$\n\nExplains voltage, current, and resistance in Ohms law.');
});
test('plain-text replies resolve old citation markers into source links',()=>{
  const text='没有得到 EA 认可。\uE200cite\uE202turn0search0\uE201 两者不同。\uE200cite\uE202turn0search0\uE202turn0search5\uE201';
  const refs=[{type:'grouped_webpages',matched_text:'\uE200cite\uE202turn0search0\uE201',items:[{title:'Privacy',url:'https://r5flowstate.org/privacy/?utm_source=chatgpt.com',attribution:'R5Flowstate'}]},
    {type:'grouped_webpages',matched_text:'\uE200cite\uE202turn0search0\uE202turn0search5\uE201',items:[{url:'https://a.example/(x)',attribution:'A'},{url:'https://b.example/',title:'B'}]},
    {type:'sources_footnote',matched_text:' ',sources:[]},{type:'hidden',matched_text:'',start_idx:0,end_idx:0}];
  const [m]=api.records([{id:'a',author:{role:'assistant'},content:{content_type:'text',parts:[text]},metadata:{content_references:refs}}]).messages;
  assert.equal(m.md,'没有得到 EA 认可。（[R5Flowstate](https://r5flowstate.org/privacy/?utm_source=chatgpt.com)） 两者不同。（[A](https://a.example/%28x%29)、[B](https://b.example/)）');
});
// A group of pictures in a plain answer: its data says which pictures and how they stand; the alt has them one a paragraph.
const pictureGroup=(n,layout,extra={})=>{
  const urls=Array.from({length:n},(_,i)=>`https://images.openai.com/p${i+1}?a=(${i+1})`);
  return {type:'image_group',matched_text:`\uE200image_group\uE202{"layout":"${layout}","n":${n}}\uE201`,layout,aspect_ratio:'1:1',images:urls.map((content_url,i)=>({image_result:{content_url,title:`图 ${i+1} [a|b]`}})),alt:urls.map(u=>`![Image](${u})`).join('\n\n'),...extra};
};
const groupMessage=refs=>({id:'a',author:{role:'assistant'},recipient:'all',content:{content_type:'text',parts:[refs.map((r,i)=>`## 第 ${i+1} 组\n\n${r.matched_text}\n\n正文`).join('\n\n')]},metadata:{content_references:refs}});
const groupMd=r=>api.records([groupMessage([r])]).messages[0].md.replace(/^## 第 1 组\n\n|\n\n正文$/g,'');
test('a group of pictures in a plain answer stands on one line, by its data',()=>{
  const pic=(i,w)=>`![图 ${i} a b|${w}](https://images.openai.com/p${i}?a=%28${i}%29)`,row=(n,w)=>Array.from({length:n},(_,i)=>pic(i+1,w)).join(' ');
  const tidy=s=>s.replace(/ +(?=[\]|(a-z])/g,' ').replace(/ \|/g,'|');
  assert.equal(tidy(groupMd(pictureGroup(1,'carousel'))),row(1,480));
  assert.equal(tidy(groupMd(pictureGroup(3,'carousel'))),row(3,250));
  assert.equal(tidy(groupMd(pictureGroup(4,'bento'))),row(4,200));
  assert.equal(tidy(groupMd(pictureGroup(2,'bento'))),row(2,250));
  // a layout or a type name not seen before: a row, no picture lost, with or without the alt
  assert.equal(tidy(groupMd(pictureGroup(3,'masonry'))),row(3,250));
  assert.equal(tidy(groupMd(pictureGroup(3,'carousel',{type:'photo_set',alt:undefined}))),row(3,250));
  // a backtick in two titles would make code of what is between them, and the two pictures one
  const ticks=pictureGroup(2,'carousel');ticks.images.forEach(i=>{i.image_result.title='a`b';});
  assert.equal((groupMd(ticks).match(/!\[a b\|250\]/g)||[]).length,2);
  // no pictures in the data, or an address missing: the alt, as before
  const plain=pictureGroup(3,'carousel');
  assert.equal(groupMd({...plain,images:undefined}),plain.alt);
  assert.equal(groupMd({...plain,images:[...plain.images.slice(0,2),{image_result:{}}]}),plain.alt);
});
test('HTML: the groups are a row, one large and two small, or one picture 480 wide, from their addresses',async()=>{
  const {runExport}=require('../scripts/edge-harness.cjs');
  const message=groupMessage([pictureGroup(3,'carousel'),pictureGroup(4,'bento'),pictureGroup(1,'carousel')]);
  const raw={conversation_id:'c',title:'t',current_node:'a',mapping:{r:{id:'r',parent:null,children:['a'],message:null},a:{id:'a',parent:'r',children:[],message}}};
  const {html,errors}=await runExport(raw,{html:'single'});assert.deepEqual(errors,[]);
  const row=/<div class="gallery row">(.*?)<\/div>/.exec(html)[1],bento=/<div class="gallery bento">(.*?)<\/div>/.exec(html)[1];
  assert.equal(row.match(/<img src="https:\/\/images\.openai\.com\//g).length,3);
  assert.equal(bento.match(/<img src="https:\/\/images\.openai\.com\//g).length,3);
  assert.match(html,/<summary>\+1<\/summary>/);
  const one=/<p>(<img [^>]*width="480"[^>]*>)<\/p>/.exec(html);assert.ok(one);assert.doesNotMatch(one[1],/thumb/);
});
// A plain answer with one of ChatGPT's widgets: the text has only a marker, the alt is empty, what it shows is in data.
const widgetMark=n=>`\uE200genui\uE202{"w":${n}}\uE201`;
const widgetMessage=refs=>({id:'a',author:{role:'assistant'},recipient:'all',content:{content_type:'text',parts:[refs.map((_,i)=>`前 ${i}\n\n${widgetMark(i)}\n\n后 ${i}`).join('\n\n')]},metadata:{content_references:refs.map((r,i)=>({type:'client_defined_widget',matched_text:widgetMark(i),alt:'',refs:[],...r}))}});
const barChart={category:'visualization',data:{widget_type:'charts_widget_v2',content:{chartType:'bar',layout:'vertical',meta:{title:'多边形数量',description:'部分公开数据',footer:'口径不完全一致。'},xKey:'character',series:[{dataKey:'polygons',label:'面数'}],data:[{character:'Snake',polygons:14000},{character:'Drake',polygons:26584}]}}};
test('a chart in a plain answer is not lost: its title, numbers and notes are in the text',()=>{
  const {md}=api.records([widgetMessage([barChart])]).messages[0];
  assert.equal(md,['前 0','多边形数量','部分公开数据','| character | 面数 |\n| --- | ---: |\n| Snake | 14000 |\n| Drake | 26584 |','口径不完全一致。','后 0'].join('\n\n'));
});
test('other widgets in a plain answer: code, a letter, a formula, a map; one not known is named',()=>{
  const {md,contentReferences}=api.records([widgetMessage([
    {category:'code_block',data:{widget_type:'code_block',language:'python',content:'print(1)'}},
    {category:'writing_block',data:{widget_type:'writing_block',variant:'email',subject:'主题',content:'Hi **Bob**'}},
    {category:'learning_block',data:{content:'a^2'}},
    {category:'map',data:{points:[{name:'One',address:'1 Main St',latitude:40.7,longitude:-73.8}]}},
    {category:'app_block',data:{widget_type:'app_block'}},
    {category:'brand_new',data:{widget_type:'brand_new',title:'新组件'}},
    {category:'code_block',alt:'替代文字',data:{widget_type:'code_block',content:'x'}}
  ])]).messages[0];
  const part=n=>md.slice(md.indexOf(`前 ${n}`)+3,md.indexOf(`后 ${n}`)).trim();
  assert.equal(part(0),'```python\nprint(1)\n```');assert.equal(part(1),'**主题**\n\nHi **Bob**');assert.equal(part(2),'$$\na^2\n$$');
  assert.match(part(3),/!\[[^\]]*\]\(map:3\)[\s\S]*\*\*One\*\*[\s\S]*1 Main St/);assert.equal(contentReferences.length,7);
  assert.equal(part(4),'ChatGPT 组件：app_block');assert.equal(part(5),'ChatGPT 组件：新组件');assert.equal(part(6),'替代文字');
  assert.doesNotMatch(md,/[\uE000-\uF8FF]/);
});
test('the chart of a plain answer is in the HTML, the ZIP and the PDF',async()=>{
  const {runExport}=require('../scripts/edge-harness.cjs');
  const raw={conversation_id:'c',title:'t',current_node:'a',mapping:{r:{id:'r',parent:null,children:['a'],message:null},a:{id:'a',parent:'r',children:[],message:widgetMessage([barChart])}}};
  const page=(await runExport(structuredClone(raw),{html:'single'})).html.replace(/<script[\s\S]*?<\/script>/g,''),zip=(await runExport(structuredClone(raw),{})).md,pdf=(await runExport(structuredClone(raw),{mode:'pdf'})).pdf.md;
  for(const text of [page,zip,pdf])for(const word of ['多边形数量','Drake','26584','口径不完全一致。'])assert.ok(text.includes(word),word);
});
test('search images are fetched through the extension, other hosts through the page',async()=>{
  const seen=[],png=new Uint8Array([0x89,0x50,0x4e,0x47,13,10,26,10]);
  const files=await api.downloadUrls({urls:['https://images.openai.com/a','https://cdn.example/b.png'],fetch:async u=>{seen.push(['page',u]);return {ok:true,headers:{get:()=>'image/png'},blob:async()=>new Blob([png],{type:'image/png'})};},fetchImage:async u=>{seen.push(['ext',u]);return new Blob([png]);},prefix:'assets/ui-m-'});
  assert.deepEqual(seen,[['ext','https://images.openai.com/a'],['page','https://cdn.example/b.png']]);
  assert.deepEqual(files.map(f=>f.path),['assets/ui-m-1.png','assets/ui-m-2.png']);
});
test('map widgets become a map picture marker, then a place list with category, rating, address and links',()=>{
  const point=(name,extra={})=>({name,category:'Seafood market',address:'1 Main St, Queens, NY',description:'Live lobster tanks.',latitude:40.75,longitude:-73.87,entity:{name,rating:4.5,rating_scale:5,review_count:120,price_str:'$$',website_url:'https://shop.example/',provider_url:'https://www.yelp.com/biz/x',...extra}});
  const refs=[{type:'hidden'},{type:'client_defined_widget',category:'map',data:{fill:true,min_height:300,points:[point('Fish Market'),point('Jmart',{website_url:null,rating:3,review_count:null,price_str:null})]}}];
  const tree=run(`__dil.jsx(__dil.Fragment,null,__dil.jsx("text",null,"附近："),__dil.jsx("__chatgptClientDefinedWidget",{"invocationId":"m1"}))`,{refs,widgets:{m1:{status:'resolved',refIndex:1}}});
  const segs=render.segments(tree);assert.deepEqual(segs.map(s=>s.kind),['md']);
  assert.equal(md(tree),['附近：','','📍 地图：2 个地点','','![地图：2 个地点](map:1)','',
    '- **[Fish Market](https://shop.example/)** · Seafood market · ★4.5（120 条评价）',
    '  1 Main St, Queens, NY · [地图](https://www.google.com/maps/search/?api=1&query=40.75,-73.87)',
    '  Live lobster tanks.',
    '- **[Jmart](https://www.yelp.com/biz/x)** · Seafood market · ★3',
    '  1 Main St, Queens, NY · [地图](https://www.google.com/maps/search/?api=1&query=40.75,-73.87)',
    '  Live lobster tanks.'].join('\n'));
  assert.deepEqual(render.appBlocks({clientDefinedWidgets:{m1:{refIndex:1}}},refs),[]);
});
test('a product page address in card data is not fetched as a picture, and a web page that comes back is not kept',async()=>{
  const page='https://shop.example/products/x?utm_source=chatgpt.com';
  const dil={constants:{hero:{imageUrl:'https://cdn.example/hero.png'},cover:{url:'https://cdn.example/cover.jpg'},buy:{productUrl:page,page_url:page,link:{url:page}}},
    appData:{opGenui:{linkMetadataByUrl:{[page]:{linkType:'PRODUCT_OFFER',productUrl:page,imageUrl:'https://cdn.example/never.png'}},entityActions:{ready:true}}}};
  assert.deepEqual(api.dilImageUrls(dil).sort(),['https://cdn.example/cover.jpg','https://cdn.example/hero.png']);
  const files=await api.downloadUrls({urls:[page,'https://cdn.example/hero.png'],fetch:async u=>({ok:true,headers:{get:()=>u===page?'text/html; charset=utf-8':'image/png'},blob:async()=>new Blob(['x'],{type:u===page?'text/html':'image/png'})})});
  assert.equal(files[0].error,'not an image');assert.equal(files[0].blob,undefined);assert.ok(files[1].blob);
});
