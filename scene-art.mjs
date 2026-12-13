const NS='http://www.w3.org/2000/svg';

function shape(parent,tag,attributes){
  const node=document.createElementNS(NS,tag);
  for(const [name,value] of Object.entries(attributes))node.setAttribute(name,String(value));
  parent.append(node);
  return node;
}

function line(parent,x1,y1,x2,y2,color,width=3){
  shape(parent,'line',{x1,y1,x2,y2,stroke:color,'stroke-width':width,'stroke-linecap':'round'});
}

function person(svg,x,y,shirt,pose='neutral'){
  shape(svg,'ellipse',{cx:x,cy:y+60,rx:29,ry:7,fill:'#294c4140'});
  shape(svg,'path',{d:`M ${x-23} ${y+24} Q ${x-16} ${y+14} ${x} ${y+16} Q ${x+16} ${y+14} ${x+23} ${y+24} L ${x+28} ${y+58} L ${x-28} ${y+58} Z`,fill:shirt});
  shape(svg,'path',{d:`M ${x-16} ${y-5} Q ${x-14} ${y-24} ${x+3} ${y-22} Q ${x+19} ${y-21} ${x+17} ${y-1} Z`,fill:'#34463d'});
  shape(svg,'circle',{cx:x,cy:y, r:15,fill:'#dfaa82'});
  shape(svg,'path',{d:`M ${x-17} ${y-4} Q ${x-12} ${y-27} ${x+10} ${y-21} L ${x+18} ${y-8} Q ${x+4} ${y-12} ${x-17} ${y-4} Z`,fill:'#34463d'});
  const hand=pose==='point'?[x+42,y+17]:pose==='wave'?[x+33,y-5]:[x+31,y+39];
  line(svg,x+18,y+30,hand[0],hand[1],'#dfaa82',9);
  shape(svg,'circle',{cx:hand[0],cy:hand[1],r:5,fill:'#dfaa82'});
}

function speech(svg,x,y,accent,side='left'){
  shape(svg,'rect',{x,y,width:66,height:28,rx:13,fill:'#fffdf7',stroke:accent,'stroke-width':2});
  shape(svg,'path',{d:side==='left'?`M ${x+17} ${y+27} l -7 9 l 20 -9`:`M ${x+49} ${y+27} l 7 9 l -20 -9`,fill:'#fffdf7',stroke:accent,'stroke-width':2,'stroke-linejoin':'round'});
  line(svg,x+16,y+11,x+47,y+11,accent,2);
  line(svg,x+16,y+18,x+36,y+18,accent,2);
}

export function sceneArt(number,label,lessonId='l01'){
  const box=document.createElement('div');box.className='draft-art';
  const svg=shape(box,'svg',{viewBox:'0 0 320 180','aria-hidden':'true',focusable:'false'});
  const lesson=Number(lessonId.slice(1))||1;
  const hue=(142+(lesson-1)*29)%360;
  const accent=`hsl(${hue} 42% 35%)`;
  const soft=`hsl(${hue} 33% 89%)`;
  const shirt=`hsl(${hue} 39% 41%)`;
  shape(svg,'rect',{x:0,y:0,width:320,height:180,fill:soft});
  shape(svg,'circle',{cx:277,cy:28,r:22,fill:'#f9dc97'});
  shape(svg,'path',{d:'M 0 139 Q 80 130 160 139 T 320 139 L 320 180 L 0 180 Z',fill:'#c5d7bf'});
  shape(svg,'rect',{x:0,y:142,width:320,height:38,fill:'#bfd1b8'});
  if(number===1){
    shape(svg,'rect',{x:21,y:21,width:125,height:102,rx:10,fill:'#d2d8ca'});
    shape(svg,'rect',{x:25,y:17,width:117,height:100,rx:9,fill:'#fffdf5',stroke:accent,'stroke-width':3});
    shape(svg,'rect',{x:37,y:30,width:93,height:15,rx:5,fill:accent});
    for(const y of [58,71,84])line(svg,38,y,112,y,'#9eb6aa',4);
    shape(svg,'circle',{cx:94,cy:91,r:13,fill:'none',stroke:accent,'stroke-width':4});
    line(svg,103,100,116,111,accent,4);
    person(svg,229,88,shirt,'point');
    shape(svg,'rect',{x:248,y:92,width:16,height:30,rx:4,fill:'#354b49'});
    shape(svg,'rect',{x:251,y:96,width:10,height:21,rx:2,fill:'#d5ebdb'});
  }else if(number===2){
    shape(svg,'rect',{x:137,y:65,width:46,height:67,rx:10,fill:'#394a48'});
    shape(svg,'rect',{x:143,y:72,width:34,height:47,rx:5,fill:'#f8fff8'});
    shape(svg,'circle',{cx:160,cy:125,r:3,fill:'#e1f2e5'});
    speech(svg,27,28,accent,'left');
    speech(svg,226,29,accent,'right');
    person(svg,70,94,shirt,'wave');
    person(svg,250,94,'#688bad','neutral');
    line(svg,121,81,132,75,accent,3);
    line(svg,188,75,199,81,accent,3);
  }else if(number===3){
    shape(svg,'rect',{x:105,y:31,width:125,height:105,rx:10,fill:'#d0dccb'});
    shape(svg,'rect',{x:100,y:26,width:125,height:105,rx:10,fill:'#fffdf7',stroke:accent,'stroke-width':3});
    shape(svg,'rect',{x:100,y:26,width:125,height:23,rx:9,fill:accent});
    for(const x of [127,166,204])for(const y of [66,85,104])shape(svg,'circle',{cx:x,cy:y,r:5,fill:x===166&&y===85?'#e6a957':'#b8cec0'});
    shape(svg,'circle',{cx:267,cy:55,r:22,fill:'#fffdf5',stroke:accent,'stroke-width':3});
    line(svg,267,55,267,42,accent,3);
    line(svg,267,55,278,62,accent,3);
    person(svg,57,91,shirt,'point');
  }else{
    shape(svg,'rect',{x:18,y:24,width:64,height:65,rx:8,fill:'#fffdf5',stroke:accent,'stroke-width':3});
    line(svg,31,44,70,44,accent,3);
    line(svg,31,57,62,57,accent,3);
    shape(svg,'rect',{x:91,y:119,width:138,height:13,rx:5,fill:'#9e755a'});
    shape(svg,'rect',{x:105,y:131,width:10,height:31,rx:3,fill:'#86634d'});
    shape(svg,'rect',{x:205,y:131,width:10,height:31,rx:3,fill:'#86634d'});
    shape(svg,'rect',{x:137,y:107,width:50,height:11,rx:3,fill:'#fffdf5',stroke:'#c6d4c7'});
    speech(svg,174,26,accent,'right');
    person(svg,74,91,shirt,'neutral');
    person(svg,251,91,'#6e8fb0','wave');
  }
  const caption=document.createElement('span');caption.className='draft-scene-label';caption.textContent=`${number}. ${label}`;box.append(caption);
  return box;
}