const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const types = {".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".json":"application/json"};
const allowed = new Set(["index.html","styles.css","solar.js","app.js","icon.svg"]);
http.createServer((req,res)=>{
  let name;
  try { name = decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\//,"") || "index.html"; }
  catch { res.writeHead(400).end(); return; }
  if(!["GET","HEAD"].includes(req.method) || !allowed.has(name)){res.writeHead(404).end("Not found");return;}
  fs.readFile(path.join(__dirname,name),(err,data)=>{
    if(err){res.writeHead(500).end("Unable to read file");return;}
    res.writeHead(200,{"Content-Type":types[path.extname(name)]||"application/octet-stream","X-Content-Type-Options":"nosniff"});
    res.end(req.method==="HEAD"?undefined:data);
  });
}).listen(Number(process.env.PORT)||4173,"127.0.0.1",()=>console.log("ShadeShift Lab is available at http://127.0.0.1:"+(process.env.PORT||4173)));
