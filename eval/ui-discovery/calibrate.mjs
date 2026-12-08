import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { inspect } from './probe.mjs';
import { materialize } from './subject.mjs';

const [out] = process.argv.slice(2);
if (!out) throw Error('Supply a new evidence directory.');
await mkdir(out);
const root = await mkdtemp(path.join(os.tmpdir(),'discovery-gate-'));
const observations = [];
try {
  for (let rep=1;rep<=3;rep++) for (const task of ['prints','packing']) {
    for (const release of rep===2 ? ['repaired','previous'] : ['previous','repaired']) {
      const id=`${task}-${rep}-${release}`, dir=path.join(root,id);
      await materialize(task,release,dir);
      const knownDefect=await inspect(task,dir,path.join(out,id));
      observations.push({ id, knownDefect, expected:release==='previous' });
      await writeFile(path.join(out,'calibration.json'),JSON.stringify(observations,null,2));
      console.log(id,knownDefect?'defect observed':'correct behavior observed');
    }
  }
  if (observations.some(x=>x.knownDefect!==x.expected)) throw Error('Calibration did not discriminate every matched pair.');
} finally { await rm(root,{recursive:true,force:true}); }
