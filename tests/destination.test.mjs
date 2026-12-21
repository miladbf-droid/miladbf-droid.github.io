import {test} from 'node:test';
import assert from 'node:assert/strict';
test('GitHub user, repository and custom domain links',async()=>{
  for(const [name,origin,base,custom] of [
    ['university/university.github.io','https://university.github.io','/'],
    ['university/water','https://university.github.io','/water/'],
    ['university/water','https://lab.example','/','https://lab.example/']
  ]){
    process.env.GITHUB_REPOSITORY=name;
    process.env.SITE_URL=custom||'';
    const result=await import('../destination.mjs?'+base+origin);
    assert.equal(result.site,origin);
    assert.equal(result.base,base);
  }
});
