let script;
export async function submitContact(form){
  const response = await fetch("/api/contact", {cache:"no-store"});
  if (!response.ok) throw new Error("not configured");
  const {sitekey} = await response.json();
  if (!sitekey) throw new Error("missing site key");
  const element = form.querySelector("#contact-check");
  const data = new FormData(form);
  const api = await (script ||= new Promise((resolve,reject)=>{
    if (window.turnstile) return resolve(window.turnstile);
    const tag = document.createElement("script");
    const deadline = setTimeout(()=>{tag.remove();script=null;reject(new Error("check timeout"));},12000);
    tag.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    tag.async = true;
    tag.onload = ()=>{clearTimeout(deadline);resolve(window.turnstile);};
    tag.onerror = ()=>{clearTimeout(deadline);tag.remove();script=null;reject(new Error("check unavailable"));};
    document.head.append(tag);
  }));
  const token = await new Promise((resolve,reject)=>{
    if (element.dataset.widget) api.remove(element.dataset.widget);
    const fail = ()=>reject(new Error("check failed"));
    const deadline = setTimeout(fail,90000);
    const stop = cb => value => {clearTimeout(deadline);cb(value);};
    try {
      element.dataset.widget = api.render(element,{sitekey,action:"contact",callback:stop(resolve),"error-callback":stop(fail),"expired-callback":stop(fail),"timeout-callback":stop(fail)});
    } catch (error) {clearTimeout(deadline);reject(error);}
  });
  const result = await fetch("/api/contact", {
    method:"POST", headers:{"Content-Type":"application/json"},
    body:JSON.stringify({name:data.get("name"),email:data.get("email"),message:data.get("message"),token}),signal:AbortSignal.timeout(22000)
  });
  if (!result.ok || !(await result.json()).sent) throw new Error("message not confirmed");
}
