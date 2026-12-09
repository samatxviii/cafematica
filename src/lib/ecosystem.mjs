const format=n=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:10}).format(n);
export function calculate(kind,values){
 if(!Array.isArray(values)||values.some(n=>!Number.isFinite(n)))throw Error('Informe números válidos.');
 const [a,b,c]=values;
 if(kind==='fracoes'){
  if(values.length!==2||!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||b===0)throw Error('Informe números inteiros válidos e denominador diferente de zero.');
  let x=Math.abs(a),y=Math.abs(b);while(y){[x,y]=[y,x%y];}
  const sign=b<0?-1:1;
  return 'Resultado: '+(sign*a/x)+'/'+(sign*b/x)+' (dividindo pelo MDC '+x+').';
 }
 let result;
 if(kind==='porcentagem'&&values.length===2)result=(a/100)*b;
 else if(kind==='regra-de-tres'&&values.length===3){if(a===0)throw Error('A deve ser diferente de zero.');result=(b/a)*c;}
 else throw Error('Revise os valores informados.');
 if(!Number.isFinite(result))throw Error('O resultado ultrapassa o limite de cálculo.');
 return 'Resultado: '+format(result);
}
