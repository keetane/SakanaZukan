import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {join} from 'node:path';
const run=promisify(execFile),app=process.env.TYPING_FISHING_NATIVE_TEST_APP;
for(const language of ['ja','en'])test(`native ${language} startup has zero windows and releases its ephemeral server`,{skip:process.platform!=='darwin'||!app},async()=>{
  const {stdout,stderr}=await run(join(app,'Contents/MacOS/TypingFishingLauncher'),['--smoke-test',`--language=${language}`],{timeout:20000,maxBuffer:32768});
  assert.match(stdout,/LAUNCHER_WINDOW_COUNT 0/);assert.doesNotMatch(stderr,/LAUNCHER_FAILED/);
  const address=stdout.match(/LAUNCHER_READY (http:\/\/127\.0\.0\.1:\d+\/)/)?.[1];assert.ok(address);assert.notEqual(new URL(address).port,'5173');
  await assert.rejects(fetch(address,{signal:AbortSignal.timeout(1000)}));
});
