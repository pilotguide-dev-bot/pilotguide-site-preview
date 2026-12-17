(function(){
"use strict";
var d=document;d.documentElement.classList.add("js");
var hdr=d.querySelector(".hdr");
function onScroll(){var y=window.scrollY;if(hdr)hdr.classList.toggle("scrolled",y>8);var m=d.querySelector(".mcta");if(m)m.classList.toggle("show",y>560);}
window.addEventListener("scroll",onScroll,{passive:true});onScroll();
var mb=d.querySelector(".menu-btn"),nav=d.querySelector(".nav");
if(mb&&nav){mb.addEventListener("click",function(){var o=nav.classList.toggle("open");mb.setAttribute("aria-expanded",o?"true":"false");});nav.addEventListener("click",function(e){if(e.target.tagName==="A"){nav.classList.remove("open");mb.setAttribute("aria-expanded","false");}});}
// reveal
var rv=[].slice.call(d.querySelectorAll(".rv"));
if("IntersectionObserver" in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target);}});},{rootMargin:"0px 0px -8% 0px"});rv.forEach(function(el){io.observe(el);});}else{rv.forEach(function(el){el.classList.add("in");});}

// ---------- route planner ----------
var AP={KLAX:["Los Angeles",33.9425,-118.408],KVNY:["Van Nuys",34.2098,-118.49],KLAS:["Las Vegas",36.0803,-115.1524],KPHX:["Phoenix Sky Harbor",33.4343,-112.0116],KSDL:["Scottsdale",33.6229,-111.9105],KSEA:["Seattle",47.4499,-122.3118],KAPA:["Denver Centennial",39.5701,-104.8493],KASE:["Aspen",39.2219,-106.8682],KDAL:["Dallas Love Field",32.8459,-96.8509],KHOU:["Houston Hobby",29.6458,-95.2772],KXNA:["Northwest Arkansas",36.2816,-94.3078],KLIT:["Little Rock",34.7294,-92.2248],KMEM:["Memphis",35.0424,-89.9767],KMSY:["New Orleans",29.9933,-90.259],KBNA:["Nashville",36.1245,-86.6782],KMDW:["Chicago Midway",41.7856,-87.7527],KOSH:["Oshkosh",43.9844,-88.557],KATL:["Atlanta",33.6367,-84.4279],KMIA:["Miami",25.7954,-80.2901],KTEB:["Teterboro",40.8501,-74.0608],KBOS:["Boston",42.3629,-71.0064]};
var from=d.getElementById("pl-from"),to=d.getElementById("pl-to"),spd=d.getElementById("pl-spd");
if(from&&to&&spd){
  var ids=Object.keys(AP).sort(function(a,b){return AP[a][0].localeCompare(AP[b][0]);});
  ids.forEach(function(id){[from,to].forEach(function(s){var o=d.createElement("option");o.value=id;o.textContent=id+" \u00b7 "+AP[id][0];s.appendChild(o);});});
  from.value="KLIT";to.value="KHOU";
  var svg=d.getElementById("pl-svg"),W=600,H=340;
  function px(lat,lon){return [ (lon+126)/(126-66)*W , (50.5-lat)/(50.5-23.5)*H ];}
  var NS="http://www.w3.org/2000/svg";
  function el(n,a){var e=d.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);return e;}
  var g=el("g",{"class":"grid"});
  for(var lon=-125;lon<=-65;lon+=5){var p=px(0,lon);g.appendChild(el("line",{x1:p[0],x2:p[0],y1:0,y2:H}));}
  for(var lat=25;lat<=50;lat+=5){var q=px(lat,0);g.appendChild(el("line",{x1:0,x2:W,y1:q[1],y2:q[1]}));}
  svg.appendChild(g);
  var route=el("path",{"class":"route",id:"pl-route"});svg.appendChild(route);
  var dots={};
  ids.forEach(function(id){var p=px(AP[id][1],AP[id][2]);var c=el("circle",{cx:p[0],cy:p[1],r:3,"class":"ap"});var t=el("text",{x:p[0]+6,y:p[1]-6,"class":"ap-l"});t.textContent=id;svg.appendChild(c);svg.appendChild(t);dots[id]=[c,t];});
  var plane=el("g",{});plane.appendChild(el("path",{d:"M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z",fill:"#fff",transform:"translate(-12,-12) scale(.9)"}));
  var am=el("animateMotion",{dur:"6s",repeatCount:"indefinite",rotate:"auto"});var mp=el("mpath",{});mp.setAttributeNS("http://www.w3.org/1999/xlink","href","#pl-route");mp.setAttribute("href","#pl-route");am.appendChild(mp);
  var pg=el("g",{});pg.appendChild(el("g",{transform:"rotate(90)"}));pg.firstChild.appendChild(plane);pg.appendChild(am);svg.appendChild(pg);
  var R=3440.065,rad=Math.PI/180;
  function calc(){
    var a=AP[from.value],b=AP[to.value],k=+spd.value;
    d.getElementById("pl-spd-o").textContent=k+" kt";
    var f1=a[1]*rad,f2=b[1]*rad,dl=(b[2]-a[2])*rad,df=f2-f1;
    var h=Math.sin(df/2)*Math.sin(df/2)+Math.cos(f1)*Math.cos(f2)*Math.sin(dl/2)*Math.sin(dl/2);
    var nm=2*R*Math.asin(Math.min(1,Math.sqrt(h)));
    var y=Math.sin(dl)*Math.cos(f2),x=Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl);
    var brg=(Math.atan2(y,x)/rad+360)%360;
    var mins=Math.round(nm/k*60);
    d.getElementById("pl-dist").textContent=from.value===to.value?"\u2014":Math.round(nm).toLocaleString()+" nm";
    d.getElementById("pl-time").textContent=from.value===to.value?"\u2014":Math.floor(mins/60)+" h "+(mins%60)+" min";
    d.getElementById("pl-crs").textContent=from.value===to.value?"\u2014":("00"+Math.round(brg)%360).slice(-3)+"\u00b0 true";
    d.getElementById("pl-tag").textContent=from.value+" \u2192 "+to.value;
    var p1=px(a[1],a[2]),p2=px(b[1],b[2]);var mx=(p1[0]+p2[0])/2,my=(p1[1]+p2[1])/2;var dx=p2[0]-p1[0],dy=p2[1]-p1[1];var L=Math.sqrt(dx*dx+dy*dy)||1;var off=Math.min(60,L*.18);
    var cx=mx+dy/L*off*(dx>0?-1:1),cy=my-Math.abs(dx/L)*off;
    route.setAttribute("d","M"+p1[0]+" "+p1[1]+" Q"+cx+" "+cy+" "+p2[0]+" "+p2[1]);
    for(var id in dots){var on=id===from.value||id===to.value;dots[id][0].classList.toggle("on",on);dots[id][0].setAttribute("r",on?5:3);dots[id][1].classList.toggle("on",on);}
  }
  [from,to,spd].forEach(function(e){e.addEventListener("input",calc);});
  d.getElementById("pl-swap").addEventListener("click",function(){var t=from.value;from.value=to.value;to.value=t;calc();});
  calc();
}

// ---------- METAR decoder ----------
var G=[
 ["METAR","Report type","A routine weather observation, normally issued once an hour.","If you see SPECI here instead, it is a special report issued because conditions changed significantly."],
 ["KDFW","Station","The airport the report is for, by its four-letter ICAO identifier. KDFW is Dallas/Fort Worth, Texas.","Identifiers in the contiguous United States start with K."],
 ["101753Z","Date and time","Observed on the 10th day of the month at 17:53 Zulu (UTC).","Check the time first. An old report describes weather that may already be gone."],
 ["18012G20KT","Wind","Wind from 180 degrees (south) at 12 knots, gusting to 20 knots.","The direction is where the wind is coming from, in degrees true. Compare it with your runway to judge the crosswind."],
 ["10SM","Visibility","Visibility is 10 statute miles.","In U.S. reports, 10SM usually means 10 miles or more."],
 ["FEW050","Clouds","A few clouds at 5,000 feet above the ground.","Cloud heights are in hundreds of feet: 050 is 5,000 ft. FEW and SCT layers do not count as a ceiling."],
 ["BKN250","Clouds","A broken cloud layer at 25,000 feet above the ground.","The lowest BKN or OVC layer is the ceiling. Here that is 25,000 ft."],
 ["24/12","Temperature and dew point","Temperature 24\u00b0C, dew point 12\u00b0C.","When the two numbers are close together, fog or low cloud becomes more likely. An M in front means minus."],
 ["A3002","Altimeter","Altimeter setting 30.02 inches of mercury.","Set this on your altimeter so it shows the correct altitude."]
];
var mt=d.getElementById("metar");
if(mt){
  var cur=0,btns=[];
  G.forEach(function(gr,i){var b=d.createElement("button");b.type="button";b.textContent=gr[0];b.setAttribute("aria-pressed","false");b.addEventListener("click",function(){show(i);});mt.appendChild(b);btns.push(b);});
  function show(i){cur=(i+G.length)%G.length;btns.forEach(function(b,j){b.setAttribute("aria-pressed",j===cur?"true":"false");});var gr=G[cur];d.getElementById("dc-k").textContent=gr[0];d.getElementById("dc-h").textContent=gr[1];d.getElementById("dc-p").textContent=gr[2];d.getElementById("dc-t").textContent=gr[3];d.getElementById("dc-n").textContent=(cur+1)+" / "+G.length;}
  d.getElementById("dc-prev").addEventListener("click",function(){show(cur-1);});
  d.getElementById("dc-next").addEventListener("click",function(){show(cur+1);});
  show(3);
}
// ---------- crosswind ----------
var rw=d.getElementById("xw-rwy"),wd=d.getElementById("xw-dir"),ws=d.getElementById("xw-spd");
if(rw&&wd&&ws){
  function xw(){
    var r=+rw.value,w=+wd.value,s=+ws.value;
    d.getElementById("xw-rwy-o").textContent=(r<10?"0":"")+r+" ("+(r*10)+"\u00b0)";
    d.getElementById("xw-dir-o").textContent=("00"+w).slice(-3)+"\u00b0";
    d.getElementById("xw-spd-o").textContent=s+" kt";
    var ang=(w-r*10)*Math.PI/180;var c=s*Math.sin(ang),h=s*Math.cos(ang);
    var cr=Math.round(Math.abs(c));d.getElementById("xw-c").textContent=cr===0?"0 kt":cr+" kt from the "+(c>0?"right":"left");
    var hr=Math.round(Math.abs(h));d.getElementById("xw-h").textContent=(h>=0?"Headwind ":"Tailwind ")+hr+" kt";
    d.getElementById("xw-runway").setAttribute("transform","rotate("+(r*10)+" 90 90)");
    d.getElementById("xw-arrow").setAttribute("transform","rotate("+w+" 90 90)");
    d.getElementById("xw-num").textContent=(r<10?"0":"")+r;
  }
  [rw,wd,ws].forEach(function(e){e.addEventListener("input",xw);});xw();
}
d.querySelectorAll("[data-year]").forEach(function(e){e.textContent=new Date().getFullYear();});
})();
