// runs every Nth test of a file: SHARD=i/n
const M=require('module'),o=M._load,[i,n]=process.env.SHARD.split('/').map(Number);let c=0;
M._load=function(q,...a){const r=o.call(this,q,...a);if(q!=='node:test')return r;const t=function(name,...x){return (c++%n===i)?r(name,...x):undefined};return Object.assign(t,{after:r.after,before:r.before,test:t,afterEach:r.afterEach,beforeEach:r.beforeEach})};
