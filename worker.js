/* roda o modelo de recorte (ISNet, pacote @imgly/background-removal-data) fora da tela principal */
importScripts('ort.js');
let session;
const get=async u=>{const r=await fetch(u);if(!r.ok)throw new Error('falta '+u);return new Uint8Array(await r.arrayBuffer())};
async function load(){
 ort.env.wasm.numThreads=1;ort.env.wasm.simd=true;
 const local=await fetch('ort-wasm-simd.wasm',{method:'HEAD'}).then(r=>r.ok,()=>false);if(!local)ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.17.3/dist/';
 const parts=[];for(let i=0;i<11;i++){parts.push(await get('m'+String(i).padStart(2,'0')+'.bin'));postMessage({progress:(i+1)/11})}
 const model=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let o=0;for(const p of parts){model.set(p,o);o+=p.length}
 return ort.InferenceSession.create(model,{executionProviders:['wasm']})}
onmessage=async e=>{const{id,rgba}=e.data;try{
  session??=load();const s=await session,N=1024*1024,x=new Float32Array(3*N);
  for(let i=0;i<N;i++)for(let k=0;k<3;k++)x[k*N+i]=(rgba[i*4+k]-128)/256;
  const out=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',x,[1,3,1024,1024])});
  const m=out[s.outputNames[0]].data,u=new Uint8ClampedArray(N);for(let i=0;i<N;i++)u[i]=m[i]*255;
  postMessage({id,mask:u},[u.buffer])
 }catch(err){session=null;postMessage({id,error:String(err&&err.message||err)})}};
