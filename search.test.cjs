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
  '\n;globalThis.testAPI={prof,idOf,nOf,decodeProfileId,numericQueryIndex,numericSearchToken,searchProfiles,IDENTITY_CYCLE,IDENTITY_COUNT,customIndexFor,customProfileFromQuery,profileHref,legacyProf,customIdFor,decodeCustomProfileId,legacyCustomIndexFor,legacyEncodedIdOf,decodeLegacyEncodedProfileId,decodeCustomIndex,legacyCustomAliasMemory,profileTimelineActor,profileTimelineItem};';
const localStore=new Map([['nurjummath-language','en']]);
const sandbox = {localStorage:{getItem:key=>localStore.get(key)||null,setItem:(key,value)=>localStore.set(key,String(value))}, console, BigInt, Map, Math, Number, String, Array, Object, Date, URLSearchParams, TextEncoder, TextDecoder, Uint8Array};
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
// Sequential profile numbers work well beyond the first few cards.
for(let value=5n;value<=5000n;value+=1n){
 const found=api.searchProfiles(value.toString(),1)[0];
 check(found&&found.n===value-1n&&found.id===api.idOf(value-1n),`Numeric ordinal failed at ${value}`);
}
for(const token of ['#101','profile 101','user 101','id: 101']){
 const found=api.searchProfiles(token,1)[0];
 check(found&&found.n===100n,`Prefixed numeric lookup failed for ${token}`);
}
// The literal profile-card label must be accepted by the header search as well.
for(const token of ['Profile ID:1','Profile ID: 1','PROFILE ID #1','profile id 1','Profile ID: 2','Profile ID: 101','Profile ID 5000','profile id #101']){
 const found=api.searchProfiles(token,1)[0];
 const expected=/2/.test(token)&&!/101|5000/.test(token)?1n:/101/.test(token)?100n:/5000/.test(token)?4999n:0n;
 check(found&&found.n===expected,`Printed Profile ID syntax failed for ${token}`);
}
const unlimitedOrdinal=(10n**500n)+321n;
check(api.numericSearchToken('Profile ID: '+unlimitedOrdinal)===unlimitedOrdinal.toString(),
 'Profile ID prefix did not preserve a 501-digit ordinal');
check(api.searchProfiles('Profile ID: '+unlimitedOrdinal,1)[0].n===unlimitedOrdinal-1n,
 'Profile ID prefix failed for a 501-digit ordinal');
const hugeOrdinal=(10n**150n)+123456789n;
const hugeOrdinalProfile=api.searchProfiles(hugeOrdinal.toString(),1)[0];
check(hugeOrdinalProfile.n===hugeOrdinal-1n, '150-digit ordinal search lost precision');
// Zero remains a harmless alias for profile #1.
check(api.searchProfiles('0',1)[0].n===0n,'Numeric zero alias failed');
check(api.idOf(0n)==='1'&&api.prof(0n).id==='1','The first profile must display exactly Profile ID: 1');
check(api.idOf(1n)==='2'&&api.prof(1n).id==='2','The second profile must display exactly Profile ID: 2');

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
 // The decimal ID printed on a generated custom profile must recover that exact profile,
 // even after reload: the ID itself reversibly contains the canonical search phrase.
 const byCustomNumericId=api.searchProfiles(p.id,1);
 check(byCustomNumericId.length===1&&byCustomNumericId[0].id===p.id&&byCustomNumericId[0].name===p.name,
  `Custom numeric ID reopened a different profile: ${phrase}`);
 check(api.decodeCustomProfileId(p.id)===phrase.trim().replace(/^@/,'').replace(/\s+/g,' '),
  `Custom ID did not decode to its search phrase: ${phrase}`);
}


// Regression: the reported old alpha ID must be migratable even when pasted first.
const previousAlphaId='9824516530000000000000000000000000000000000000000000000000000065964637126649978630420887042116482937902675543';
const previousAlpha=api.searchProfiles(previousAlphaId,1)[0];
check(previousAlpha.name==='Alpha'&&previousAlpha.custom===true&&previousAlpha.id!==previousAlphaId,
 'The exact previously reported Alpha ID did not migrate to Alpha with its new canonical ID');

// Regression: the reported alpha -> new long numeric ID -> same Alpha profile.
const alpha=api.searchProfiles('alpha',1)[0];
check(alpha.name==='Alpha','Alpha did not produce its own generated profile');
// Clear all remembered legacy mappings to simulate another browser/device.
localStore.clear();api.legacyCustomAliasMemory.clear();
const alphaById=api.searchProfiles(alpha.id,1)[0];
check(alphaById.name==='Alpha'&&alphaById.id===alpha.id,
 'Searching the numeric ID printed for alpha opened a different identity');
// Old versions used a one-way hashed ID. Once the phrase is searched in this
// browser, its previous hashed ID is also kept as a compatibility alias.
const oldAlphaId=api.legacyEncodedIdOf(api.legacyCustomIndexFor('alpha'));
const oldAlpha=api.searchProfiles(oldAlphaId,1)[0];
check(oldAlpha.name==='Alpha'&&oldAlpha.id===api.customIdFor('alpha'),
 'Previous-version alpha numeric ID did not resolve after searching alpha');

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
check(source.includes('<small class=\"pid\">${t(\'id\')}: ${esc(p.id)}</small>'),
 'Profile cards must display the canonical simple Profile ID and not the old encoded number');
const sample=api.prof(15n);
check(api.searchProfiles(`  @${sample.un.toUpperCase()}  `,1)[0].id===sample.id,'Case/whitespace username lookup failed');
// Homepage feed: every block has a shuffled mix of six posts and two profiles.
const feedStart=source.indexOf('function homeFeedItem(');
const feedEnd=source.indexOf('function feedView(',feedStart);
check(feedStart>=0&&feedEnd>feedStart,'Mixed homepage feed generator is missing');
const feedSandbox={BigInt,Math,Number,String};
vm.runInNewContext(
  `const card=()=>'<article class=\"post\"></article>';`+
  `const prof=n=>({n});const profCard=()=>'<a class=\"profile\"></a>';`+
  `const seedOf=(...x)=>x.join('').length*12345;const R=()=>()=>0.37;`+
  source.slice(feedStart,feedEnd)+
  `;globalThis.items=Array.from({length:80},(_,i)=>homeFeedItem(BigInt(i)));`,
  feedSandbox,{timeout:20000});
check(feedSandbox.items.filter(x=>x.includes('class=\"post\"')).length===60,
 'Mixed feed should include six posts per eight-item block');
check(feedSandbox.items.filter(x=>x.includes('class=\"profile\"')).length===20,
 'Mixed feed should include two profile cards per eight-item block');
check(new Set(feedSandbox.items.map(x=>x.includes('class=\"profile\"')?'P':'S')).size===2,
 'Homepage should contain both posts and profile discoveries');

// A profile timeline mixes the owner with multiple other deterministic actors.
const timelineOwner=api.prof(77n);
const timelineActors=Array.from({length:100},(_,i)=>api.profileTimelineActor(timelineOwner,BigInt(i)));
check(timelineActors.some(x=>x.id===timelineOwner.id),'Timeline should include posts by the profile owner');
check(timelineActors.some(x=>x.id!==timelineOwner.id),'Timeline should include other actors');
check(new Set(timelineActors.map(x=>x.id)).size>50,'Timeline authors should appear in a randomized order, not one repeated actor');
check(api.profileTimelineActor(timelineOwner,17n).id===api.profileTimelineActor(timelineOwner,17n).id,'Timeline author sequence must be deterministic');

console.log(JSON.stringify({
 identityCombinations:api.IDENTITY_CYCLE.length,
 ordinalSearch:['1–5000', '#101', 'profile 101', '150-digit ordinal'],
 arbitraryQueries:arbitrary.length,
 hugeIDLengths:hugeIndexes.map(n=>api.idOf(n).length),
 testedMixedFeedItems:80,
 feedPosts:60,
 feedProfileCards:20,
 testedProfileTimelineAuthors:100,
 tests:'PASS'
},null,2));
