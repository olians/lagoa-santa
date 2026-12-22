"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const email="lagoasanta360@gmail.com";
  const base="https://olians.github.io/lagoa-santa/";
  const form=$("pedido"), type=$("tipo"), name=$("estabelecimento"), message=$("mensagem"), ref=$("referencia"), state=$("estado"), preview=$("revisao");
  const params=new URLSearchParams(location.hash.slice(1));
  const id=(params.get("id")||"").slice(0,90);
  const validId=/^[a-zA-Z0-9_.:-]{1,90}$/.test(id)?id:"";
  const types={
    correcao:["Correção de ficha","O que precisa ser corrigido?",true,true],
    remocao:["Remoção de ficha","Informações adicionais (opcional)",true,false],
    atualizacao:["Atualização pelo responsável","Quais dados devem ser atualizados?",true,true],
    cadastro:["Cadastro gratuito","Atividade, região e contato comercial autorizado",true,true],
    imagem:["Retirada ou correção de imagem","Qual imagem ou marca deve ser retirada ou ajustada?",true,true],
    privacidade:["Exercício de direitos de privacidade","Qual direito você deseja exercer ou qual dado deseja revisar?",false,true],
    outro:["Outra solicitação","Como podemos ajudar?",false,true]
  };
  const initialType=Object.hasOwn(types,params.get("tipo"))?params.get("tipo"):"correcao";
  const initialName=(params.get("nome")||"").slice(0,160);
  const fichaLink=validId?base+"#id="+encodeURIComponent(validId):"";
  const initialRef=fichaLink;
  if(validId){$("voltarFicha").href="./#id="+encodeURIComponent(validId);$("voltarFicha").textContent="Voltar à ficha";}
  type.value=initialType;name.value=initialName;ref.value=initialRef;
  let prepared="";
  const invalidate=()=>{preview.hidden=true;prepared="";$("resumo").value="";$("enviar").href="mailto:"+email;state.textContent="";};
  function update(){
    const t=types[type.value]||types.outro;
    $("reqNome").textContent=t[2]?"(obrigatório)":"(opcional)";
    name.required=t[2];message.required=t[3];
    $("tituloMensagem").textContent=t[1];
    invalidate();
  }
  type.addEventListener("change",update);
  form.addEventListener("input",invalidate);
  form.addEventListener("reset",()=>setTimeout(()=>{type.value=initialType;name.value=initialName;ref.value=initialRef;update();state.textContent="Campos limpos."},0));
  form.addEventListener("submit",e=>{
    e.preventDefault();
    const t=types[type.value]||types.outro;
    if((t[2]&&!name.value.trim())||(t[3]&&!message.value.trim())){
      state.textContent="Preencha os campos obrigatórios sem usar apenas espaços.";return;
    }
    const details=[["Tipo",t[0]],["Estabelecimento",name.value.trim()],["ID da ficha",validId],["Link ou referência",ref.value.trim()],["Vínculo",$("vinculo").value],["Pedido",message.value.trim()]].filter(x=>x[1]);
    prepared="Olá, equipe Lagoa Santa 360!\n\n"+details.map(x=>x[0]+": "+x[1]).join("\n")+"\n\nAguardo retorno pelo e-mail de envio.";
    const subject="[Lagoa Santa 360] "+t[0];
    $("resumo").value=prepared;
    $("enviar").href="mailto:"+email+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(prepared);
    preview.hidden=false;state.textContent="Mensagem pronta para revisão. Nenhuma mensagem foi enviada.";
    $("resumo").focus();
  });
  $("copiar").addEventListener("click",async()=>{
    if(!prepared)return;
    try{await navigator.clipboard.writeText(prepared);state.textContent="Mensagem copiada. Cole-a no seu e-mail para "+email+"."}
    catch{$("resumo").focus();$("resumo").select();state.textContent="Copie manualmente o texto selecionado."}
  });
  $("editar").addEventListener("click",()=>{invalidate();type.focus();});
  form.hidden=false;update();
})();
