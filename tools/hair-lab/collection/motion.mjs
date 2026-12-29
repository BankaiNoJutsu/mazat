import {resolve} from "node:path";
import {readFileSync,existsSync,mkdirSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {stage,folder} from "../render.mjs";
import {track} from "../whole/action.mjs";
import {renderStrips} from "../strips.mjs";
import {design,path} from "./build.mjs";
import {frame} from "./view.mjs";
import {selection} from "./list.mjs";
const args=process.argv.slice(2);
const versions=["stock","mixed"],dir=resolve(folder,"action");
const file=k=>resolve(dir,k+".json");
mkdirSync(dir,{recursive:true});
const keys=selection(args);
const skipped=new Set();
if(!args.includes("--film")) await stage(async run=>{
 for(const key of keys) {
  const camera=frame(key);
  const token=createHash("sha256").update(JSON.stringify(camera)).update(readFileSync(import.meta.filename));
  for(const v of versions)token.update(readFileSync(path(key,v)+".vrm"));
  const hash=token.digest("hex");
  if(args.includes("--reuse")&&existsSync(file(key))&&JSON.parse(readFileSync(file(key))).hash===hash){
    if(existsSync(resolve(dir,"motion",key+".mp4"))&&existsSync(resolve(dir,key+".film"))&&readFileSync(resolve(dir,key+".film"),"utf8")===hash)skipped.add(key);
    continue;
  }
  const model=design(key);
  await track(run,key,{versions,model,camera,file:file(key)});
  const report=JSON.parse(readFileSync(file(key)));
  report.hash=hash;
  writeFileSync(file(key),JSON.stringify(report));
 }
});
if(!args.includes("--track")&&skipped.size!==keys.length)await renderStrips({
  args,dir,keys:keys.filter(k=>!skipped.has(k)),camera:k=>JSON.parse(readFileSync(file(k))).shots,editions:()=>versions,stills:false
});
if(!args.includes("--track")) for(const k of keys.filter(k=>!skipped.has(k)))writeFileSync(resolve(dir,k+".film"),JSON.parse(readFileSync(file(k))).hash);
