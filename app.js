
const articles = [
 {title:"A Practical Guide to Choosing AI Tools for Your Small Business",category:"AI Tools",time:"7 min read",desc:"A simple framework for finding AI tools that solve real business problems without adding unnecessary subscriptions.",url:"article-ai-tools-small-business.html"},
 {title:"ChatGPT vs Gemini: How to Compare AI Assistants",category:"AI Tools",time:"6 min read",desc:"Compare AI assistants by task, workflow, privacy needs and the quality of their outputs—not just hype.",url:"article-chatgpt-vs-gemini.html"},
 {title:"How to Build a More Productive Digital Workflow",category:"Productivity",time:"5 min read",desc:"A practical method to reduce repetitive work by combining task management, documents and automation.",url:"article-digital-workflow.html"},
 {title:"What to Look for in a CRM for a Small Business",category:"Software",time:"8 min read",desc:"Understand contacts, pipelines, reporting, integrations and pricing before choosing customer-management software.",url:"article-crm-small-business.html"},
 {title:"Free and Low-Cost Project Management Tools: A Selection Checklist",category:"Software",time:"6 min read",desc:"Evaluate project tools based on team size, task visibility, collaboration and upgrade costs.",url:"article-project-tools.html"},
 {title:"A Beginner’s Guide to No-Code Automation",category:"Automation",time:"7 min read",desc:"Learn how to map a repetitive process and decide whether a no-code automation is worth building.",url:"article-no-code-automation.html"},

 // Batch 1: researched editorial guides
 {title:'A Practical Framework for Evaluating AI Tools',category:'AI Tools',time:"5 min read",desc:'Choose AI software by testing a defined task, evidence quality, privacy, workflow fit and total cost—not by feature lists alone.',url:'article-evaluating-ai-tools.html'},
 {title:'Prompt Design: How to Give AI Clear, Testable Instructions',category:'AI Tools',time:"5 min read",desc:'A practical method for writing prompts that specify the task, context, constraints, evidence and output format.',url:'article-prompt-design.html'},
 {title:'How to Map a Business Process Before Automating It',category:'Automation',time:"5 min read",desc:'Map the real workflow, exceptions, data and ownership before connecting apps or building an automation.',url:'article-map-process-before-automation.html'},
 {title:'A Practical Method for Turning Meeting Notes into Action',category:'Productivity',time:"5 min read",desc:'Turn meeting notes into accountable actions by separating decisions, tasks, owners, deadlines and unresolved questions.',url:'article-meeting-notes-to-actions.html'},
 {title:'A Small Business Checklist for Securing Online Accounts',category:'Cybersecurity',time:"5 min read",desc:'Reduce account takeover risk with unique passwords, multi-factor authentication, access reviews and recovery planning.',url:'article-small-business-account-security.html'},
 {title:'How to Evaluate SaaS Software Before You Subscribe',category:'Software',time:"5 min read",desc:'A vendor-neutral checklist for assessing software fit, data portability, security, support and total cost before committing.',url:'article-evaluate-saas-before-subscribe.html'},
 {title:'How to Check AI-Generated Information Before You Use It',category:'AI Tools',time:"5 min read",desc:'A repeatable verification workflow for checking claims, dates, citations, calculations and omissions in AI-generated material.',url:'article-verify-ai-generated-information.html'},
 {title:'Designing Human Approval Steps in Automated Workflows',category:'Automation',time:"5 min read",desc:'Use human approval gates for high-impact, uncertain or irreversible automation actions without slowing every routine task.',url:'article-human-approval-automation.html'},
 {title:'How to Build a Simple Digital Knowledge Base for a Small Team',category:'Productivity',time:"5 min read",desc:'Create a searchable team knowledge base with clear ownership, consistent page structure and a lightweight review process.',url:'article-small-team-knowledge-base.html'},
 {title:'Using AI for Customer Support Without Losing the Human Touch',category:"AI Tools",time:"6 min read",desc:'A practical framework for using AI to assist customer support while protecting accuracy, privacy, escalation and customer trust.',url:'article-ai-customer-support.html'},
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
