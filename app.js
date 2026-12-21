
const articles = [
 {title:"A Practical Guide to Choosing AI Tools for Your Small Business",category:"AI Tools",time:"7 min read",desc:"A simple framework for finding AI tools that solve real business problems without adding unnecessary subscriptions.",url:"article-ai-tools-small-business.html"},
 {title:"ChatGPT vs Gemini: How to Compare AI Assistants",category:"AI Tools",time:"6 min read",desc:"Compare AI assistants by task, workflow, privacy needs and the quality of their outputs—not just hype.",url:"article-chatgpt-vs-gemini.html"},
 {title:"How to Build a More Productive Digital Workflow",category:"Productivity",time:"5 min read",desc:"A practical method to reduce repetitive work by combining task management, documents and automation.",url:"article-digital-workflow.html"},
 {title:"What to Look for in a CRM for a Small Business",category:"Software",time:"8 min read",desc:"Understand contacts, pipelines, reporting, integrations and pricing before choosing customer-management software.",url:"article-crm-small-business.html"},
 {title:"Free and Low-Cost Project Management Tools: A Selection Checklist",category:"Software",time:"6 min read",desc:"Evaluate project tools based on team size, task visibility, collaboration and upgrade costs.",url:"article-project-tools.html"},
 {title:"A Beginner’s Guide to No-Code Automation",category:"Automation",time:"7 min read",desc:"Learn how to map a repetitive process and decide whether a no-code automation is worth building.",url:"article-no-code-automation.html"}
];
const grid=document.querySelector("#articleGrid");
const search=document.querySelector("#searchInput");
const filters=[...document.querySelectorAll(".filter")];
let active="All";
function render(){
 const q=(search?.value||"").toLowerCase();
 const list=articles.filter(a=>(active==="All"||a.category===active)&&`${a.title} ${a.desc} ${a.category}`.toLowerCase().includes(q));
 if(!grid)return;
 grid.innerHTML=list.length?list.map(a=>`<article class="card"><span class="tag">${a.category}</span><h3>${a.title}</h3><p>${a.desc}</p><span class="meta">${a.time} · FUTURE AI GLOBE EDITORIAL</span><a class="read" href="${a.url}">Read guide ↗</a></article>`).join(""):`<div class="empty">No guides match that search. Try another keyword.</div>`;
}
if(search)search.addEventListener("input",render);
filters.forEach(b=>b.addEventListener("click",()=>{active=b.dataset.category;filters.forEach(x=>x.classList.toggle("active",x===b));render()}));
const menu=document.querySelector(".menu-btn"),nav=document.querySelector(".navlinks");
if(menu&&nav)menu.addEventListener("click",()=>nav.classList.toggle("open"));
render();
