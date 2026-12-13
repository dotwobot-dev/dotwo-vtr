const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');const {EventEmitter}=require('node:events');
async function harness(){
 const handlers=new Map(),windows=[],sent=[],dock=[],about=[];
 class Win extends EventEmitter {constructor(options){super();this.options=options;this.destroyed=false;this.webContents={send:(...x)=>sent.push(x)};windows.push(this);}async loadFile(){}isDestroyed(){return this.destroyed}close(){this.destroyed=true;this.emit('closed')}setBounds(){}setFullScreen(){}focus(){}static getAllWindows(){return windows.filter(w=>!w.destroyed)}}
 const app=new EventEmitter();Object.assign(app,{requestSingleInstanceLock:()=>true,whenReady:()=>Promise.resolve(),getPath:()=>'/synthetic/userData',getVersion:()=>"0.2.0",quit:()=>{},dock:{setIcon:x=>dock.push(x)},setAboutPanelOptions:x=>about.push(x)});
 const ipc=new EventEmitter();ipc.handle=(n,f)=>handlers.set(n,f);
 const electron={app,BrowserWindow:Win,dialog:{},ipcMain:ipc,screen:{getAllDisplays:()=>[{id:1,bounds:{x:0,y:0,width:1920,height:1080}}]},shell:{openExternal:()=>{throw Error('NO_EXTERNAL_IN_FIXTURE')}}};
 const mockfs={...fs,promises:{...fs.promises,rm:async()=>{},mkdir:async()=>{}}};
 const source=fs.readFileSync(path.join(__dirname,'../electron/main.cjs'),'utf8');
 vm.runInNewContext(source,{require:n=>n==='electron'?electron:n==='fs'?mockfs:n==='./updates.cjs'?require('../electron/updates.cjs'):require(n),__dirname:path.join(__dirname,'../electron'),process:{...process,platform:'darwin'},console});
 await new Promise(resolve=>setImmediate(resolve));await new Promise(resolve=>setImmediate(resolve));return {handlers,windows,sent,dock,about,ipc};
}
test('salida abre/cierra/reabre, cierre externo coherente y sin controles',async()=>{
 const h=await harness(),call=(n,...a)=>h.handlers.get(n)({},...a);
 assert.equal(call('display:status'),false);assert.equal(call('display:close'),true);
 assert.equal(await call('display:open',1),true);assert.equal(call('display:status'),true);
 h.ipc.emit('display:state',{}, {item:{id:'synthetic'}});
 assert.equal(await call('display:open',1),true);assert.equal(h.windows.length,2);
 assert.equal(call('display:close'),true);assert.equal(call('display:status'),false);
 assert.equal(await call('display:open',1),true);assert.equal(h.windows.length,3);
 assert.deepEqual(JSON.parse(JSON.stringify(h.sent.filter(x=>x[0]==='display:state').at(-1)[1])),{item:{id:'synthetic'}});
 h.windows.at(-1).close();assert.equal(call('display:status'),false);assert.equal(h.sent.at(-1)[1],false);
 assert.equal(h.windows[1].options.frame,false);assert.equal(h.windows[1].options.fullscreen,true);
});
test('Dock y About usan icono propio existente e incluido en paquete',async()=>{
 const h=await harness();assert.equal(h.dock.length,1);assert.ok(fs.existsSync(h.dock[0]));assert.equal(h.about[0].applicationIcon,h.dock[0]);
 const p=require('../package.json');assert.ok(p.build.files.includes('build/icon.png'));assert.equal(p.build.mac.icon,'build/icon.icns');
});
test('download sin oferta comprobada no abre URL arbitraria',async()=>{const h=await harness();assert.equal(await h.handlers.get('updates:download')({}),false)});
