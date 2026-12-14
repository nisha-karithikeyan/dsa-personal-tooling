// Supply the two JSON operations used by the practice input/output contract.
// Parsing uses JSON.parse and never evaluates submitted input as JavaScript.
Sk.builtinFiles.files['src/lib/json.js'] = `
var $builtinmodule = function () {
  return {
    loads: new Sk.builtin.func(function (value) {
      if (!Sk.builtin.checkString(value)) throw new Sk.builtin.TypeError("loads expects a string");
      try { return Sk.ffi.remapToPy(JSON.parse(Sk.ffi.remapToJs(value))); }
      catch (error) { throw new Sk.builtin.ValueError("Invalid JSON input"); }
    }),
    dumps: new Sk.builtin.func(function (value) {
      try { return new Sk.builtin.str(JSON.stringify(Sk.ffi.remapToJs(value))); }
      catch (error) { throw new Sk.builtin.TypeError("Value cannot be encoded as JSON"); }
    })
  };
};
`;
onmessage=async ({data})=>{
 let output='',lines=data.input.split('\n');
 Sk.configure({__future__:Sk.python3,output:s=>{output+=s;if(output.length>16000)throw Error('Output limit exceeded')},inputfun:()=>Promise.resolve(lines.shift()??''),inputfunTakesPrompt:true,read:name=>{if(!(name in Sk.builtinFiles.files))throw Error('Module unavailable');return Sk.builtinFiles.files[name]}});
 try{await Sk.misceval.asyncToPromise(()=>Sk.importMainWithBody('<practice>',false,data.code,true));postMessage({output})}catch(e){postMessage({error:String(e),output})}
}
