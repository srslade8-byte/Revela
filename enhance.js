/* melhora o detalhe de fotos com zoom digital (ESRGAN x2, licença MIT) fora da tela principal */
importScripts('tf.js');
let model;
const CORE=128,PAD=12,T=CORE+PAD*2;
async function load(){
 if(!await tf.setBackend('webgl'))throw new Error('sem WebGL');await tf.ready();
 tf.env().set('WEBGL_DELETE_TEXTURE_THRESHOLD',0);/* endereço completo: com o nome solto o tfjs procura os pesos na raiz do site */
 return tf.loadLayersModel(new URL('sr.json',self.location.href).href)}
onmessage=async e=>{try{
  const{full,base,W,H,half,hw,hh}=e.data;model??=load();const net=await model;
  const tw=Math.min(T,hw),th=Math.min(T,hh),nx=Math.ceil(hw/CORE),ny=Math.ceil(hh/CORE);let done=0;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const cx=i*CORE,cy=j*CORE,x0=Math.min(Math.max(cx-PAD,0),hw-tw),y0=Math.min(Math.max(cy-PAD,0),hh-th);
   const inp=new Float32Array(tw*th*3);for(let y=0;y<th;y++)for(let x=0;x<tw;x++){const s=((y0+y)*hw+x0+x)*4,d=(y*tw+x)*3;for(let k=0;k<3;k++)inp[d+k]=half[s+k]/255}
   const out=tf.tidy(()=>net.predict(tf.tensor4d(inp,[1,th,tw,3])).clipByValue(0,1));const o=await out.data();out.dispose();
   const ex=Math.min((cx+CORE)*2,W),ey=Math.min((cy+CORE)*2,H);
   for(let Y=cy*2;Y<ey;Y++)for(let X=cx*2;X<ex;X++){
    const s=((Y-y0*2)*tw*2+(X-x0*2))*3,d=(Y*W+X)*4;
    /* soma só o detalhe de luz que a IA recupera além de uma ampliação comum:
     nada do original é apagado e as cores continuam iguais */
    let v=(o[s]*.2126+o[s+1]*.7152+o[s+2]*.0722)*255-(base[d]*.2126+base[d+1]*.7152+base[d+2]*.0722);
    v=v<-48?-48:v>48?48:v;full[d]+=v;full[d+1]+=v;full[d+2]+=v}
   postMessage({progress:++done/(nx*ny)})}
  postMessage({full},[full.buffer])
 }catch(err){model=null;postMessage({error:String(err&&err.message||err)})}};
