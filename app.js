(function(){
"use strict";
var D = window.BUS_DATA, R = D.routes, cur = R[0].id;
var norm = function(n){ return n.replace(/[（(].*?[）)]/g,"").trim(); };
var $ = function(s,el){ return (el||document).querySelector(s); };
var esc = function(s){ return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); };
var byId = {}; R.forEach(function(r){ byId[r.id]=r; });
// 站名 → 經過的路線與位置
var idx = {};
R.forEach(function(r){ r.stops.forEach(function(s,i){ var k=norm(s.n); (idx[k]=idx[k]||[]).push({r:r.id,i:i,s:s}); }); });
var shared = function(k){ var ids={}; (idx[k]||[]).forEach(function(x){ids[x.r]=1;}); return Object.keys(ids).length>1; };

function pill(r){ return '<span class="pill" style="background:'+byId[r].color+'">'+r+'</span>'; }
function arrow(t){ return t==="L"?"◀ 單邊":t==="R"?"▶ 單邊":t==="T"?"起迄點":"雙邊"; }

// ---------- 路線清單
function drawRoutes(){
  $("#routes").innerHTML = R.map(function(r){
    return '<button class="route'+(r.id===cur?' on':'')+'" data-id="'+r.id+'"><span class="num" style="background:'+r.color+'">'+r.id+'</span><span class="meta"><b>'+esc(r.from)+' – '+esc(r.to)+'</b><br>'+esc(r.fare.split("（")[0])+'・'+r.stops.length+' 站</span></button>';
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll(".route"), function(b){ b.onclick=function(){ cur=b.dataset.id; drawRoutes(); drawStrip(); }; });
}

// ---------- 站序圖（SVG，每列 N 站）
function drawStrip(){
  var r = byId[cur], N = 16, colW = 70, padX = 40, rowH = 230, W = padX*2 + colW*(N-1) + 20, rows = Math.ceil(r.stops.length/N), H = rows*rowH + 20;
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" style="width:100%;min-width:760px;height:auto" role="img" aria-label="路線 '+r.id+' 站序圖">';
  for (var row=0; row<rows; row++){
    var y = 36 + row*rowH, a = row*N, b = Math.min(a+N, r.stops.length)-1;
    svg += '<line x1="'+padX+'" y1="'+y+'" x2="'+(padX+colW*(b-a))+'" y2="'+y+'" stroke="'+r.color+'" stroke-width="8" stroke-linecap="round" opacity=".9"/>';
    if (row>0) svg += '<text x="6" y="'+(y-14)+'" font-size="11" style="fill:var(--sub)">續</text>';
    for (var i=a; i<=b; i++){
      var s = r.stops[i], x = padX + colW*(i-a), k = norm(s.n), sh = shared(k);
      svg += '<g class="stop" data-k="'+esc(k)+'" data-i="'+i+'">';
      if (s.t==="L"||s.t==="R"){
        svg += '<circle cx="'+x+'" cy="'+y+'" r="13" fill="#fff" stroke="'+(sh?'var(--hot)':r.color)+'" stroke-width="3" class="'+(sh?'shared':'')+'"/>';
        svg += '<path d="'+(s.t==="L"?'M'+(x+4)+','+(y-6)+' L'+(x-6)+','+y+' L'+(x+4)+','+(y+6)+' Z':'M'+(x-4)+','+(y-6)+' L'+(x+6)+','+y+' L'+(x-4)+','+(y+6)+' Z')+'" fill="'+r.color+'"/>';
      } else if (s.t==="T"){
        svg += '<circle cx="'+x+'" cy="'+y+'" r="14" fill="#fff" stroke="'+r.color+'" stroke-width="4"/><circle cx="'+x+'" cy="'+y+'" r="6" fill="'+r.color+'"/>';
      } else {
        svg += '<circle cx="'+x+'" cy="'+y+'" r="12" fill="#fff" stroke="'+(sh?'var(--hot)':'#16292c')+'" stroke-width="3.5" class="'+(sh?'shared':'')+'"/>';
      }
      if (s.f) svg += '<path d="M'+x+','+(y-26)+' l8,8 l-8,8 l-8,-8 z" fill="#16292c"/>';
      // 站名（直排）
      var name = s.n, main = norm(name), sub = name.slice(main.length), chars = main.split(""), ty = y+30;
      svg += '<text x="'+x+'" y="'+ty+'" font-size="15" text-anchor="middle">';
      chars.forEach(function(c,j){ svg += '<tspan x="'+x+'" dy="'+(j?16:0)+'">'+esc(c)+'</tspan>'; });
      svg += '</text>';
      if (sub) svg += '<text x="'+(x+0)+'" y="'+(ty+16*chars.length+12)+'" font-size="10" text-anchor="middle" style="fill:var(--sub)">'+esc(sub)+'</text>';
      if (s.m) svg += '<rect x="'+(x-8)+'" y="'+(y-34)+'" width="16" height="14" rx="3" fill="#1d6fb8"/><text x="'+x+'" y="'+(y-23)+'" font-size="9" text-anchor="middle" style="fill:#fff">捷</text>';
      svg += '</g>';
    }
  }
  svg += '</svg>';
  var info = '<dl class="info"><dt>路線</dt><dd>'+pill(r.id)+' '+esc(r.from)+' – '+esc(r.to)+'</dd><dt>營運</dt><dd>'+esc(r.op)+'</dd><dt>首末班</dt><dd>'+esc(r.hours)+'</dd><dt>收費</dt><dd>'+esc(r.fare)+'</dd><dt>班距</dt><dd>'+esc(r.headway)+'</dd>'+(r.note?'<dt>備註</dt><dd>'+esc(r.note)+'</dd>':'')+'</dl>';
  var leg = '<div class="legend"><span><i></i>雙邊設站</span><span><i style="border-color:var(--hot)"></i>其他路線也停靠（可轉乘）</span><span>◀▶ 單邊設站</span><span>◆ 分段點／緩衝區</span><span style="color:#1d6fb8">捷 捷運站</span><span>點站名看轉乘</span></div>';
  var topo = ""; if (r.visits){ var seg = function(kind,title,note){ var xs = r.visits.filter(function(v){return v.k===kind;}); return xs.length ? '<div style="margin:6px 0"><b>'+title+'（'+xs.length+' 站）</b> <span style="color:var(--sub);font-size:12px">'+note+'</span><div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;font-size:13px">'+xs.map(function(v,i){ return '<span style="border:1px solid var(--line);border-radius:6px;padding:1px 6px;'+(v.m?'color:#1d6fb8;':'')+'">'+(i+1)+' '+esc(v.n)+'</span>'; }).join('→')+'</div></div>' : ''; };
    topo = '<div class="info" style="display:block"><b>行駛順序（'+(r.topology==='loop'?'繞圈路線':'一般路線')+'）</b><div style="font-size:13px;color:var(--sub);margin:2px 0 6px">由 route_topology.py 依箭頭判斷：'+(r.topology==='loop'?'從 '+esc(r.start)+' 沿線到接點「'+esc(r.junction)+'」，進入單向繞圈再接回接點，沿原線回 '+esc(r.start)+'。':'')+(r.topology_ok===false?' ⚠ 自我檢查有問題':'')+'</div>'+seg('out','去程','雙邊站＋去程單邊站')+seg('loop','繞圈','只有單向，繞一圈')+seg('in','回程','雙邊站＋回程單邊站')+'</div>'; }
  $("#strip").innerHTML = info + topo + leg + '<div class="svgwrap">' + svg + '</div>';
  Array.prototype.forEach.call(document.querySelectorAll("g.stop"), function(g){ g.onclick=function(){ showStop(g.dataset.k); }; });
}

// ---------- 站牌面板
function showStop(k){
  var list = idx[k]||[], by = {};
  list.forEach(function(x){ (by[x.r]=by[x.r]||[]).push(x); });
  var html = '<h3 style="margin:0 24px 6px 0">'+esc(k)+'</h3>';
  html += Object.keys(by).length>1 ? '<p style="margin:0 0 8px;color:var(--hot)">可在此轉乘 '+Object.keys(by).length+' 條路線</p>' : '<p style="margin:0 0 8px;color:var(--sub)">只有這張圖裡的一條路線停靠</p>';
  html += Object.keys(by).map(function(id){
    return '<div style="margin:6px 0">'+pill(id)+by[id].map(function(x){ var r=byId[id], nx=r.stops[x.i+1], pv=r.stops[x.i-1];
      return '<div style="font-size:13px;margin:2px 0 2px 4px">'+esc(x.s.n)+'・'+arrow(x.s.t)+'<br><span style="color:var(--sub)">圖上前一站：'+esc(pv?pv.n:"—")+'；下一站：'+esc(nx?nx.n:"—")+'</span></div>'; }).join("")+'</div>';
  }).join("");
  var vars = {}; list.forEach(function(x){ vars[x.s.n]=1; });
  html += '<div style="margin-top:8px">'+Object.keys(vars).map(function(v){ return '<button class="btn spbtn" data-v="'+esc(v)+'">站牌圖：'+esc(v)+'</button> '; }).join("")+'</div>';
  $("#pbody").innerHTML = html; $("#panel").classList.add("on");
  Array.prototype.forEach.call(document.querySelectorAll(".spbtn"), function(b){ b.onclick=function(){ showTab("spider"); drawSpider(b.dataset.v); $("#panel").classList.remove("on"); }; });
}
$("#close").onclick = function(){ $("#panel").classList.remove("on"); };

// ---------- 搜尋
$("#q").addEventListener("input", function(){
  var q = this.value.trim(), out = "";
  if (q){ Object.keys(idx).filter(function(k){ return k.indexOf(q)>-1; }).slice(0,30).forEach(function(k){
    var ids={}; idx[k].forEach(function(x){ids[x.r]=1;});
    out += '<div class="hit" data-k="'+esc(k)+'">'+esc(k)+' <small>'+Object.keys(ids).map(pill).join("")+'</small></div>'; }); }
  $("#qres").innerHTML = out || (q?'<div class="hit"><small>找不到（只有這 4 張圖裡的站）</small></div>':"");
  Array.prototype.forEach.call(document.querySelectorAll(".hit[data-k]"), function(h){ h.onclick=function(){ showStop(h.dataset.k); }; });
});

// ---------- 共站矩陣
function drawMatrix(){
  var ks = Object.keys(idx).filter(shared);
  // 排序：依在第一條出現的路線的位置
  var order = {}; R.forEach(function(r){ r.stops.forEach(function(s,i){ var k=norm(s.n); if(order[k]===undefined) order[k]=r.id.length*0+R.indexOf(r)*1000+i; }); });
  ks.sort(function(a,b){ return order[a]-order[b]; });
  var head = '<tr><th>共站（兩條以上路線停靠）</th>'+R.map(function(r){ return '<th><span class="num" style="background:'+r.color+'">'+r.id+'</span></th>'; }).join("")+'</tr>';
  var body = ks.map(function(k){
    return '<tr><td><a href="#" data-k="'+esc(k)+'" style="color:var(--accent);text-decoration:none">'+esc(k)+'</a></td>'+R.map(function(r){
      var xs = (idx[k]||[]).filter(function(x){return x.r===r.id;});
      return '<td>'+(xs.length?xs.map(function(x){ return x.s.t==="L"?"◀":x.s.t==="R"?"▶":"●"; }).join(" "):"")+'</td>'; }).join("")+'</tr>'; }).join("");
  $("#matrix").innerHTML = '<p style="color:var(--sub);font-size:14px">● 雙邊設站、◀▶ 單邊設站；同一路線出現多個符號是因為圖上同名站牌出現多次。共 '+ks.length+' 個共站。</p><table class="m">'+head+body+'</table>';
  Array.prototype.forEach.call(document.querySelectorAll("#matrix a"), function(a){ a.onclick=function(e){ e.preventDefault(); showStop(a.dataset.k); }; });
}

function showTab(id){ Array.prototype.forEach.call(document.querySelectorAll(".tabs button,.tab"), function(x){ x.classList.remove("on"); }); $('.tabs button[data-tab="'+id+'"]').classList.add("on"); $("#"+id).classList.add("on"); }
Array.prototype.forEach.call(document.querySelectorAll(".tabs button"), function(b){ b.onclick=function(){ showTab(b.dataset.tab); }; });

// ---------- 站牌圖（使用者示意圖：下方是本站，各路線往上；前面密集、後面只列主要站與終點；最後一個共站之後，線彎曲分岔）
var spSide = "back";
function drawSpider(k){
  var cols = [];
  var mainOf = function(s){ return s.m || s.f || shared(norm(s.n)); };
  var pri = function(s){ return shared(norm(s.n)) ? 0 : (s.m ? 1 : (s.f ? 2 : 3)); };
  R.forEach(function(r){
    if (r.visits){
      r.visits.forEach(function(v,p){
        if (v.n!==k) return; var grp = v.k==="in" ? "fwd" : "back";
        if (spSide!==grp) return;
        var seq = []; for (var j=p-1; j>=0; j--) seq.push(r.visits[j]);
        if (seq.length) cols.push({r:r.id, color:r.color, dir:(grp==="fwd"?1:-1), kind:v.k, seq:seq});
      });
      return;
    }
    (idx[norm(k)]||[]).filter(function(x){ return x.r===r.id && x.s.n===k; }).forEach(function(x){
      var n = r.stops.length, s = x.s;
      [["fwd",1],["back",-1]].forEach(function(d){
        var dir = d[1]; if ((s.t==="L" && dir===1) || (s.t==="R" && dir===-1)) return;
        if (spSide==="fwd" && dir!==1) return; if (spSide==="back" && dir!==-1) return;
        var seq = []; for (var j=x.i-dir; j>=0 && j<n; j-=dir){ var t=r.stops[j]; if ((dir===1 && t.t==="L") || (dir===-1 && t.t==="R")) continue; seq.push(t); }
        if (seq.length) cols.push({r:r.id, color:r.color, dir:dir, seq:seq.slice()});
      });
    });
  });
  cols.sort(function(a,b){ return (+a.r)-(+b.r) || b.dir-a.dir; });
  var nC = cols.length, rows = [], rem = cols.map(function(c){ return c.seq.map(function(s,i){ return {s:s,i:i}; }); }), guard = 0;
  // 合併：以「離本站的順序」交錯，同名站合成同一列
  while (rem.some(function(q){return q.length;}) && guard++<600){
    var heads = {}; rem.forEach(function(q,ci){ if(q.length){ var h=norm(q[0].s.n); (heads[h]=heads[h]||[]).push(ci); } });
    var best=null, bs=1e9;
    Object.keys(heads).forEach(function(h){
      var okAll = rem.every(function(q){ var p=q.map(function(o){return norm(o.s.n);}).indexOf(h); return p<=0; });
      var avg = heads[h].reduce(function(t,ci){ return t+rem[ci][0].i; },0)/heads[h].length;
      var sc = avg*10 - heads[h].length*6 + (okAll?0:40); if (sc<bs){ bs=sc; best=h; } });
    var cs = heads[best], disp = rem[cs[0]][0].s;
    rows.push({n:disp.n, m:disp.m, cols:cs.slice(), main:cs.some(function(ci){ return mainOf(rem[ci][0].s); }), pri:Math.min.apply(null, cs.map(function(ci){ return pri(rem[ci][0].s); }))}); cs.forEach(function(ci){ rem[ci].shift(); });
  }
  // 每條線最後一站＝終點
  cols.forEach(function(c,ci){ var lastName = norm(c.seq[c.seq.length-1].n); for (var q=rows.length-1;q>=0;q--){ if (norm(rows[q].n)===lastName && rows[q].cols.indexOf(ci)>-1){ (rows[q].ends=rows[q].ends||[]).push(ci); break; } } });
  var lastShared = -1; rows.forEach(function(r,q){ if (r.cols.length>1) lastShared = q; });
  var denseEnd = lastShared;   // 最後一個共站之後立刻分岔
  var dense = rows.filter(function(r,q){ return q<=denseEnd; });
  // 分岔之後：每條線先列接下來 3 站（密集），再往後只列主要站與終點
  var cnt = cols.map(function(){ return 0; }), far = [];
  rows.forEach(function(r,q){ if (q<=denseEnd) return; var near = false; r.cols.forEach(function(ci){ cnt[ci]++; if (cnt[ci]<=3) near = true; }); if (near || r.main || r.ends){ r.near = near; far.push(r); } });
  if (far.length>10){ var fixed = far.filter(function(r){ return r.near || r.ends; }); var extra = far.filter(function(r){ return !(r.near || r.ends); }).sort(function(x,y){ return x.pri-y.pri || rows.indexOf(x)-rows.indexOf(y); }).slice(0, Math.max(0, 10-fixed.length)); far = far.filter(function(r){ return r.near || r.ends || extra.indexOf(r)>-1; }); }
  var tight = dense;
  var gapT = 30, gapW = 170, rh = 46, cx0 = 300, center = cx0 + gapT*(nC-1)/2;
  var xt = cols.map(function(c,i){ return cx0 + gapT*i; }), xw = cols.map(function(c,i){ return center + (i-(nC-1)/2)*gapW; });
  var svgW = Math.max(640, 300 + gapW*nC + 200);
  var yBase = 700, yT = function(q){ return yBase - 40 - q*rh; };
  var yDivB = yT(Math.max(tight.length-1,0)) - 26, yDivT = yDivB - 70, yF = function(q){ return yDivT - 36 - q*rh; };
  var yTop = (far.length? yF(far.length-1) : yDivT) - 96;
  var farTop = cols.map(function(c,ci){ var t = yDivT; far.forEach(function(r,q){ if (r.cols.indexOf(ci)>-1) t = Math.min(t, yF(q)); }); return t - 22; });
  var offY = -yTop + 10, H = yBase + 60 + offY;
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+svgW+' '+H+'" style="width:100%;min-width:560px;max-width:'+svgW+'px;height:auto" role="img" aria-label="'+esc(k)+' 站牌圖"><g transform="translate(0,'+offY+')">';
  cols.forEach(function(c,i){
    var d = 'M'+xt[i]+','+yBase+' L'+xt[i]+','+yDivB+' C'+xt[i]+','+(yDivB-35)+' '+xw[i]+','+(yDivB-35)+' '+xw[i]+','+yDivT+' L'+xw[i]+','+farTop[i];
    svg += '<path d="'+d+'" fill="none" stroke="'+c.color+'" stroke-width="8" stroke-linecap="round"/>';
    svg += '<rect x="'+(xw[i]-30)+'" y="'+(farTop[i]-42)+'" width="60" height="34" rx="3" fill="#fff" stroke="'+c.color+'" stroke-width="3"/><text x="'+xw[i]+'" y="'+(farTop[i]-18)+'" font-size="19" font-weight="700" text-anchor="middle" style="fill:#16292c">'+c.r+'</text>'+(c.kind?'<text x="'+xw[i]+'" y="'+(farTop[i]+14)+'" font-size="11" text-anchor="middle" style="fill:#5b6b6e">'+(c.kind==='loop'?'繞圈':c.kind==='in'?'回程':'去程')+'</text>':'');
  });
  var half = (nC-1)/2, xl = xt[0]-30, xr = xt[nC-1]+30;
  tight.forEach(function(row,q){
    var y = yT(q), a = Math.min.apply(null,row.cols), b = Math.max.apply(null,row.cols), left = a <= half;
    svg += '<rect x="'+(xt[a]-12)+'" y="'+(y-8)+'" width="'+((xt[b]-xt[a])+24)+'" height="16" rx="8" fill="#fff" stroke="#16292c" stroke-width="2.2"/>';
    var tx = left? xl : xr; svg += '<line x1="'+(left?xt[a]-14:xt[b]+14)+'" y1="'+y+'" x2="'+(left?xl+4:xr-4)+'" y2="'+y+'" stroke="#9aa9ab" stroke-width="1" stroke-dasharray="2,3"/>';
    svg += '<text x="'+tx+'" y="'+(y+5)+'" font-size="15" text-anchor="'+(left?"end":"start")+'" style="fill:#16292c">'+esc(norm(row.n))+(row.m?' 〔捷〕':'')+(row.ends?'（終點）':'')+'</text>';
  });
  far.forEach(function(row,q){ var y = yF(q);
    row.cols.forEach(function(ci){ var c = cols[ci], isEnd = row.ends && row.ends.indexOf(ci)>-1;
      svg += '<rect x="'+(xw[ci]-13)+'" y="'+(y-8)+'" width="26" height="16" rx="8" fill="'+(isEnd?c.color:'#fff')+'" stroke="'+(isEnd?c.color:'#16292c')+'" stroke-width="2.2"/>';
      svg += '<text x="'+(xw[ci]+20)+'" y="'+(y+5)+'" font-size="14" '+(isEnd?'font-weight="700"':'')+' style="paint-order:stroke;stroke:#fff;stroke-width:4px;fill:#16292c">'+esc(norm(row.n))+(row.m?' 〔捷〕':'')+(isEnd?'（終點）':'')+'</text>'; }); });
  var bl = xt[0]-60, bw = Math.max((xt[nC-1]-xt[0])+120, 170);
  svg += '<rect x="'+bl+'" y="'+yBase+'" width="'+bw+'" height="46" rx="10" fill="#15607F" stroke="#0b2f3f" stroke-width="2"/><text x="'+(bl+bw/2)+'" y="'+(yBase+30)+'" font-size="20" text-anchor="middle" style="fill:#fff">'+esc(norm(k))+'</text>';
  svg += '</g></svg>';
  var sub = k.slice(norm(k).length);
  var ctl = '<div style="margin:6px 0 10px;font-size:13px;color:#5b6b6e">選擇方向：'+[["back","方向一：去程／圖上往前"],["fwd","方向二：回程／圖上往後"]].map(function(o){ return '<label style="margin-right:12px"><input type="radio" name="spside" value="'+o[0]+'"'+(spSide===o[0]?" checked":"")+'> '+o[1]+'</label>'; }).join("")+'</div>';
  $("#spider").innerHTML = '<div class="sp"><h3>'+esc(norm(k))+(sub?' <small style="color:#5b6b6e;font-weight:400">'+esc(sub)+'</small>':'')+'</h3><div class="hint">'+(cols.length?'下方深色方塊是這個站；每條線是一條路線在這個方向進站。到最後一個共站為止的站全部列出，之後各路線的線立刻分岔；分岔後每條線先列 3 站，再往後只列主要站（共站、捷運、分段點）與終點。「圖上往後／往前」是路線圖畫出來的順序，不一定是實際行駛方向；沒有行車時間資料。':'這個站名不在 4 張路線圖裡，或這個方向沒有前一站。')+'</div>'+ctl+'<div class="svgwrap" style="border:0;padding:0">'+svg+'</div></div>';
  Array.prototype.forEach.call(document.querySelectorAll('#spider input[name=spside]'), function(i){ i.onchange=function(){ spSide=i.value; drawSpider(k); }; });
}
window.drawSpider = drawSpider;
drawRoutes(); drawStrip(); drawMatrix();
// 網址參數：#r=212&tab=matrix&stop=青年公園（方便分享與截圖）
(function(){ var h={}; location.hash.replace(/^#/,"").split("&").forEach(function(kv){ var p=kv.split("="); if(p[0]) h[p[0]]=decodeURIComponent(p[1]||""); });
  if (h.r && byId[h.r]){ cur=h.r; drawRoutes(); drawStrip(); }
  if (h.tab){ var b=document.querySelector('.tabs button[data-tab="'+h.tab+'"]'); if(b) b.onclick(); }
  if (h.spider){ showTab("spider"); drawSpider(h.spider); } if (h.stop) showStop(h.stop); if (h.q){ $("#q").value=h.q; $("#q").dispatchEvent(new Event("input")); } })();
})();
