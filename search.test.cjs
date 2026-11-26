const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync(new URL('./script.js', `file://${__filename}`), 'utf8');
const start = source.indexOf('const BASE=');
const end = source.indexOf('const T0=');
const searchStart = source.indexOf('const profileHref=');
const searchEnd = source.indexOf('function profilesView(', searchStart);
assert(start >= 0 && end > start && searchStart > end && searchEnd > searchStart,
  'Could not find the profile/search engine sections');
const core = source.slice(start, end) + '\n' + source.slice(searchStart, searchEnd) +
  '\n;globalThis.testAPI={prof,idOf,nOf,decodeProfileId,numericQueryIndex,searchProfiles,IDENTITY_CYCLE,IDENTITY_COUNT,customIndexFor,customProfileFromQuery,profileHref,legacyProf};';
const sandbox = {localStorage:{getItem:()=> 'en'}, console, BigInt, Map, Math, Number, String, Array, Object, Date, URLSearchParams};
vm.runInNewContext(core, sandbox, {timeout:20000});
const api=sandbox.testAPI;
assert(api,'Search API did not initialize');
const check=(ok,message)=>assert.ok(ok,message);

// 1, 2, 3, 4 resolve to the first through fourth profile (one-based ordinal search).
for(let value=1n;value<=4n;value++){
 const results=api.searchProfiles(value.toString(),1);
 check(results.length===1,`Numeric ${value} did not return one profile`);
 check(results[0].n===value-1n,`Numeric ${value} did not resolve to profile #${value}`);
 check(results[0].id===api.idOf(value-1n),`Numeric ${value} returned wrong exact profile ID`);
}
// Zero remains a harmless alias for profile #1.
check(api.searchProfiles('0',1)[0].n===0n,'Numeric zero alias failed');

// Every configured name pairing and generated username can be found.
check(api.IDENTITY_COUNT>0n,'Identity catalog is empty');
const ids=new Set(),handles=new Set();
for(const identity of api.IDENTITY_CYCLE){
 const p=api.prof(identity.slot);
 const exactName=api.searchProfiles(`${identity.fn} ${identity.sn}`,40);
 check(exactName.some(x=>x.name===`${identity.fn} ${identity.sn}`),`Exact name failed: ${p.name}`);
 const exactUser=api.searchProfiles('@'+p.un,1);
 check(exactUser.length===1&&exactUser[0].id===p.id,`@username failed: ${p.un}`);
 const bareUser=api.searchProfiles(p.un,1);
 check(bareUser.length===1&&bareUser[0].id===p.id,`Username failed: ${p.un}`);
 check(!ids.has(p.id),`Duplicate ID: ${p.id}`);ids.add(p.id);
 check(!handles.has(p.un),`Duplicate username: ${p.un}`);handles.add(p.un);
}

// Partial/case/diacritic and multi-field search.
check(api.searchProfiles('ayşe',40).length>0,'Diacritic-insensitive search failed');
check(api.searchProfiles('zey',40).length>0,'Partial name search failed');
check(api.searchProfiles('rahim bangladesh',40).length>0,'Combined-field search failed');

// Long numeric IDs round-trip and exact search without Number conversion.
const hugeIndexes=[0n,1n,300n,12345678901234567890n,10n**45n+987654321n,10n**120n+123456789012345678901n];
for(const index of hugeIndexes){
 const id=api.idOf(index);
 check(api.decodeProfileId(id)===index,`ID decode failed for length ${id.length}`);
 const found=api.searchProfiles(id,1);
 check(found.length===1&&found[0].n===index&&found[0].id===id,`Exact numeric ID search failed for ${id}`);
 const p=api.prof(index);
 check(api.searchProfiles(p.un,1)[0].id===id,`Large-index username failed for ${p.un}`);
}

// Every arbitrary non-empty phrase returns its own reproducible generated profile.
const arbitrary=['qzxv random 9284','My Completely New Name','@unknown-handle','SonderName','東京の新しいプロフィール','اسم عشوائي جديد','somesite.com'];
const customIds=new Set();
for(const phrase of arbitrary){
 const first=api.searchProfiles(phrase,8);
 check(first.length===1,`Arbitrary query did not return exactly one generated profile: ${phrase}`);
 const p=first[0];
 check(p.custom===true,`Arbitrary query did not create a custom profile: ${phrase}`);
 check(p.name===phrase.replace(/^@/,'').replace(/(^|[\s-])(\p{L})/gu,(_,sp,ch)=>sp+ch.toLocaleUpperCase()),`Generated profile name mismatch: ${phrase}`);
 const again=api.searchProfiles(phrase,8)[0];
 check(again.id===p.id&&again.un===p.un,`Arbitrary query was not deterministic: ${phrase}`);
 check(!customIds.has(p.id),`Different arbitrary terms collided: ${phrase}`);customIds.add(p.id);
 const byGeneratedUsername=api.searchProfiles(p.un,1);
 check(byGeneratedUsername.length===1&&byGeneratedUsername[0].id===p.id,`Generated username did not resolve: ${p.un}`);
 check(api.profileHref(p).includes(`?q=${encodeURIComponent(p.customQuery)}`),`Custom profile link lost search query: ${phrase}`);
}

// Exact old-generation usernames remain valid and reopen the matching legacy identity.
for(const index of [0n,1n,2n,42n,2999n,123456n]){
 const old=api.legacyProf(index);
 const resolved=api.searchProfiles('@'+old.un,1);
 check(resolved.length===1&&resolved[0].legacy===true&&resolved[0].id===old.id,
  `Legacy username compatibility failed: ${old.un}`);
 check(api.profileHref(resolved[0]).endsWith('?legacy=1'),`Legacy route marker missing: ${old.un}`);
}
check(api.searchProfiles('@',1).length===1,'Lone @ should still produce a profile');

// Exact username casing and whitespace are tolerated.
const sample=api.prof(15n);
check(api.searchProfiles(`  @${sample.un.toUpperCase()}  `,1)[0].id===sample.id,'Case/whitespace username lookup failed');
console.log(JSON.stringify({
 identityCombinations:api.IDENTITY_CYCLE.length,
 ordinalSearch:['1','2','3','4'],
 arbitraryQueries:arbitrary.length,
 hugeIDLengths:hugeIndexes.map(n=>api.idOf(n).length),
 tests:'PASS'
},null,2));
